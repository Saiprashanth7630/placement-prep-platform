import crypto from 'crypto';
import { NewsSourceKind, PostType, Prisma } from '@prisma/client';
import Parser from 'rss-parser';
import sanitizeHtml from 'sanitize-html';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { assertSafePublicUrl, safeFetchText } from '../utils/ssrf';

export const DEFAULT_NEWS_CONFIG = {
  includeKeywords:
    'ai, artificial intelligence, llm, machine learning, gpt, claude, gemini, openai, anthropic, agent, agents, generative, neural, deep learning, robotics',
  excludeKeywords: 'sponsored, giveaway, discount, coupon, deal, sale',
  maxAgeDays: 14,
  retentionDays: 60,
  maxPerSourcePerRun: 20,
};

export interface IngestRunSummary {
  sourcesOk: number;
  sourcesFailed: number;
  added: number;
  skipped: number;
  removed: number;
}

interface CustomFeedItem {
  title?: string;
  link?: string;
  pubDate?: string;
  isoDate?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
  enclosure?: { url?: string; type?: string };
  mediaContent?: { $?: { url?: string }; url?: string } | Array<{ $?: { url?: string }; url?: string }>;
  mediaThumbnail?: { $?: { url?: string }; url?: string } | Array<{ $?: { url?: string }; url?: string }>;
}

interface NormalizedCandidate {
  title: string;
  sourceUrl: string;
  publishedAt: Date;
  excerpt: string;
  coverUrl: string | null;
}

interface AlgoliaHit {
  title?: string | null;
  url?: string | null;
  story_text?: string | null;
  created_at?: string | null;
  created_at_i?: number | null;
}

interface AlgoliaResponse {
  hits?: AlgoliaHit[];
}

const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
  'igshid',
]);

const rssParser: Parser<Record<string, unknown>, CustomFeedItem> = new Parser({
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
    ],
  },
});

let isIngestRunning = false;

export function isIngestionInProgress(): boolean {
  return isIngestRunning;
}

export function stripHtmlToPlainText(input: string | undefined | null): string {
  if (!input) {
    return '';
  }

  const stripped = sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
  });

  // Decode basic entities that sanitize-html may preserve and collapse whitespace
  return stripped
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function trimExcerpt(text: string, maxChars = 200): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }

  const slice = cleaned.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const cutoff = lastSpace > Math.floor(maxChars * 0.6) ? lastSpace : maxChars;
  return `${slice.slice(0, cutoff).trim()}...`;
}

export function normalizeArticleUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    parsed.hash = '';
    const keysToDelete: string[] = [];
    parsed.searchParams.forEach((_val, key) => {
      const lower = key.toLowerCase();
      if (lower.startsWith('utm_') || TRACKING_PARAMS.has(lower)) {
        keysToDelete.push(key);
      }
    });
    for (const key of keysToDelete) {
      parsed.searchParams.delete(key);
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

async function normalizeSafeHttpsImageUrl(rawUrl: string | undefined | null): Promise<string | null> {
  if (!rawUrl || !rawUrl.trim()) {
    return null;
  }

  try {
    const safeUrl = await assertSafePublicUrl(rawUrl.trim(), { requireHttps: true });
    const full = safeUrl.toString();
    return full.length <= 500 ? full : null;
  } catch {
    return null;
  }
}

function extractImageCandidate(item: CustomFeedItem): string | null {
  if (item.enclosure?.url && (!item.enclosure.type || item.enclosure.type.startsWith('image/'))) {
    return item.enclosure.url;
  }

  const pickMediaUrl = (
    media: CustomFeedItem['mediaContent'] | CustomFeedItem['mediaThumbnail']
  ): string | null => {
    if (!media) return null;
    const first = Array.isArray(media) ? media[0] : media;
    if (!first) return null;
    return first.$?.url ?? first.url ?? null;
  };

  const fromMediaContent = pickMediaUrl(item.mediaContent);
  if (fromMediaContent) {
    return fromMediaContent;
  }

  const fromThumb = pickMediaUrl(item.mediaThumbnail);
  if (fromThumb) {
    return fromThumb;
  }

  // Fallback: inspect raw HTML content/summary for first <img src="https://...">
  const rawHtml = item.content ?? item.summary ?? '';
  const imgMatch = /<img[^>]+src=["'](https:\/\/[^"']+)["']/i.exec(rawHtml);
  return imgMatch?.[1] ?? null;
}

export function parseKeywordList(raw: string): string[] {
  return raw
    .split(',')
    .map((kw) => kw.trim().toLowerCase())
    .filter(Boolean);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchesWholeWordKeyword(text: string, keyword: string): boolean {
  const escaped = escapeRegExp(keyword.trim());
  if (!escaped) {
    return false;
  }
  const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
  return regex.test(text);
}

export function passesKeywordFilter(
  title: string,
  excerpt: string,
  includeKeywords: string[],
  excludeKeywords: string[]
): boolean {
  const combined = `${title} ${excerpt}`;

  for (const excluded of excludeKeywords) {
    if (matchesWholeWordKeyword(combined, excluded)) {
      return false;
    }
  }

  if (includeKeywords.length === 0) {
    return true;
  }

  return includeKeywords.some((included) => matchesWholeWordKeyword(combined, included));
}

function buildPostSlug(title: string, normalizedUrl: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'ai-news';
  const hash = crypto.createHash('sha256').update(normalizedUrl).digest('hex').slice(0, 8);
  return `${base}-${hash}`;
}

function buildHnQueryGroups(includeKeywords: string[]): string[] {
  const baseTerms = includeKeywords.length > 0 ? includeKeywords : ['ai', 'llm', 'machine learning'];
  const groups: string[] = [];
  const chunkSize = 4;

  for (let i = 0; i < baseTerms.length; i += chunkSize) {
    const chunk = baseTerms.slice(i, i + chunkSize).map((term) =>
      term.includes(' ') ? `"${term}"` : term
    );
    groups.push(chunk.join(' OR '));
  }

  // Cap query groups to keep HN fetches fast and polite
  return groups.slice(0, 4);
}

async function fetchRssCandidates(feedUrl: string): Promise<NormalizedCandidate[]> {
  const xml = await safeFetchText(feedUrl, {
    timeoutMs: 10_000,
    maxBytes: 2 * 1024 * 1024,
    requireHttps: true,
  });

  const parsed = await rssParser.parseString(xml);
  const candidates: NormalizedCandidate[] = [];

  for (const item of parsed.items ?? []) {
    const title = stripHtmlToPlainText(item.title);
    const rawLink = item.link?.trim();
    if (!title || !rawLink) {
      continue;
    }

    const normalizedLink = normalizeArticleUrl(rawLink);
    if (!normalizedLink) {
      continue;
    }

    const dateCandidate = item.isoDate ?? item.pubDate;
    const parsedDate = dateCandidate ? new Date(dateCandidate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

    const rawExcerptSource = item.contentSnippet ?? item.summary ?? item.content ?? '';
    const excerpt = trimExcerpt(stripHtmlToPlainText(rawExcerptSource), 200);
    const rawImage = extractImageCandidate(item);
    const coverUrl = await normalizeSafeHttpsImageUrl(rawImage);

    candidates.push({
      title: title.slice(0, 190),
      sourceUrl: normalizedLink,
      publishedAt,
      excerpt,
      coverUrl,
    });
  }

  return candidates;
}

async function fetchHnCandidates(
  feedUrl: string,
  includeKeywords: string[]
): Promise<NormalizedCandidate[]> {
  const baseUrl = await assertSafePublicUrl(feedUrl, { requireHttps: true });
  const queryGroups = buildHnQueryGroups(includeKeywords);
  const seenUrls = new Set<string>();
  const candidates: NormalizedCandidate[] = [];

  for (const queryGroup of queryGroups) {
    const url = new URL(baseUrl.toString());
    if (!url.searchParams.has('tags')) {
      url.searchParams.set('tags', 'story');
    }
    url.searchParams.set('query', queryGroup);
    url.searchParams.set('hitsPerPage', '20');

    const jsonText = await safeFetchText(url.toString(), {
      timeoutMs: 10_000,
      maxBytes: 2 * 1024 * 1024,
      requireHttps: true,
    });

    const data = JSON.parse(jsonText) as AlgoliaResponse;
    for (const hit of data.hits ?? []) {
      const rawUrl = hit.url?.trim();
      const title = stripHtmlToPlainText(hit.title);
      if (!rawUrl || !title) {
        continue;
      }

      const normalizedLink = normalizeArticleUrl(rawUrl);
      if (!normalizedLink || seenUrls.has(normalizedLink)) {
        continue;
      }
      seenUrls.add(normalizedLink);

      let publishedAt = new Date();
      if (hit.created_at) {
        const d = new Date(hit.created_at);
        if (!Number.isNaN(d.getTime())) {
          publishedAt = d;
        }
      } else if (typeof hit.created_at_i === 'number') {
        publishedAt = new Date(hit.created_at_i * 1000);
      }

      const excerpt = trimExcerpt(stripHtmlToPlainText(hit.story_text), 200);

      candidates.push({
        title: title.slice(0, 190),
        sourceUrl: normalizedLink,
        publishedAt,
        excerpt,
        coverUrl: null,
      });
    }
  }

  return candidates;
}

export async function getOrCreateNewsConfig() {
  const existing = await prisma.newsConfig.findUnique({ where: { id: 1 } });
  if (existing) {
    return existing;
  }

  return prisma.newsConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      ...DEFAULT_NEWS_CONFIG,
    },
  });
}

export async function runNewsIngestion(): Promise<IngestRunSummary> {
  if (isIngestRunning) {
    throw new AppError('News ingestion is already running', 409);
  }

  isIngestRunning = true;

  try {
    const config = await getOrCreateNewsConfig();
    const includeKeywords = parseKeywordList(config.includeKeywords);
    const excludeKeywords = parseKeywordList(config.excludeKeywords);
    const cutoffMs = Date.now() - config.maxAgeDays * 24 * 60 * 60 * 1000;

    const sources = await prisma.newsSource.findMany({
      where: { enabled: true },
      orderBy: { id: 'asc' },
    });

    let sourcesOk = 0;
    let sourcesFailed = 0;
    let added = 0;
    let skipped = 0;

    for (const source of sources) {
      const fetchStartedAt = new Date();

      try {
        const candidates =
          source.kind === NewsSourceKind.HN
            ? await fetchHnCandidates(source.feedUrl, includeKeywords)
            : await fetchRssCandidates(source.feedUrl);

        candidates.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());

        let matchedForSource = 0;

        for (const candidate of candidates) {
          if (matchedForSource >= config.maxPerSourcePerRun) {
            break;
          }

          if (candidate.publishedAt.getTime() < cutoffMs) {
            skipped += 1;
            continue;
          }

          if (
            !passesKeywordFilter(
              candidate.title,
              candidate.excerpt,
              includeKeywords,
              excludeKeywords
            )
          ) {
            skipped += 1;
            continue;
          }

          if (candidate.sourceUrl.length > 191) {
            skipped += 1;
            continue;
          }

          matchedForSource += 1;

          const existingByUrl = await prisma.post.findUnique({
            where: { sourceUrl: candidate.sourceUrl },
            select: { id: true },
          });

          if (existingByUrl) {
            skipped += 1;
            continue;
          }

          const slug = buildPostSlug(candidate.title, candidate.sourceUrl);

          try {
            await prisma.post.create({
              data: {
                slug,
                type: PostType.AI_NEWS,
                title: candidate.title,
                excerpt: candidate.excerpt || null,
                content: '',
                coverUrl: candidate.coverUrl,
                sourceUrl: candidate.sourceUrl,
                sourceName: source.name,
                pinned: false,
                newsSourceId: source.id,
                published: true,
                publishedAt: candidate.publishedAt,
              },
            });
            added += 1;
          } catch (error) {
            if (
              error instanceof Prisma.PrismaClientKnownRequestError &&
              error.code === 'P2002'
            ) {
              skipped += 1;
            } else {
              throw error;
            }
          }
        }

        await prisma.newsSource.update({
          where: { id: source.id },
          data: {
            lastFetchedAt: fetchStartedAt,
            lastStatus: 'ok',
            lastError: null,
          },
        });
        sourcesOk += 1;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown ingestion error';
        await prisma.newsSource.update({
          where: { id: source.id },
          data: {
            lastFetchedAt: fetchStartedAt,
            lastStatus: 'error',
            lastError: errorMessage.slice(0, 1000),
          },
        });
        sourcesFailed += 1;
      }
    }

    const retentionCutoff = new Date(
      Date.now() - config.retentionDays * 24 * 60 * 60 * 1000
    );

    const cleanupResult = await prisma.post.deleteMany({
      where: {
        type: PostType.AI_NEWS,
        pinned: false,
        OR: [
          { publishedAt: { lt: retentionCutoff } },
          { publishedAt: null, createdAt: { lt: retentionCutoff } },
        ],
      },
    });

    return {
      sourcesOk,
      sourcesFailed,
      added,
      skipped,
      removed: cleanupResult.count,
    };
  } finally {
    isIngestRunning = false;
  }
}

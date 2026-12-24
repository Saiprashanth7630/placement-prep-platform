'use client';

import {
  Clock,
  ExternalLink,
  Newspaper,
  Pin,
  Search,
  Settings,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import type { NewsItem, NewsListResponse } from '@/types/content';

const PAGE_SIZE = 12;

function formatRelativeDate(dateString: string | null, fallback: string): string {
  const date = new Date(dateString ?? fallback);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatLastUpdated(dateString: string | null): string {
  if (!dateString) {
    return 'Not updated yet';
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return 'Not updated yet';
  }
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function NewsCardImage({
  coverUrl,
  title,
}: {
  coverUrl: string | null;
  title: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!coverUrl || !coverUrl.startsWith('https://') || failed) {
    return (
      <div className="flex h-40 w-full items-center justify-center rounded-t-2xl border-b border-border bg-surface-alt/50">
        <Newspaper className="h-8 w-8 text-icon" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="h-40 w-full overflow-hidden rounded-t-2xl border-b border-border bg-surface-alt/40">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={coverUrl}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function FuturescopeFeed() {
  const { user } = useAuth();
  const [items, setItems] = useState<NewsItem[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSources() {
      try {
        const data = await apiFetch<{ sources: string[] }>('/news/sources');
        if (active) {
          setSources(data.sources);
        }
      } catch {
        if (active) {
          setSources([]);
        }
      }
    }

    void loadSources();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    const isFirstPage = page === 1;
    if (isFirstPage) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setError(null);

    async function loadNews() {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }
      if (selectedSource !== 'ALL') {
        params.set('source', selectedSource);
      }

      try {
        const data = await apiFetch<NewsListResponse>(`/news?${params.toString()}`);
        if (!active) {
          return;
        }
        setItems((prev) => (isFirstPage ? data.items : [...prev, ...data.items]));
        setTotal(data.total);
        setLastUpdated(data.lastUpdated);
      } catch (err) {
        if (active) {
          if (isFirstPage) {
            setItems([]);
          }
          setError(err instanceof Error ? err.message : 'Unable to load AI news.');
        }
      } finally {
        if (active) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }

    void loadNews();
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, selectedSource]);

  const handleSourceSelect = (source: string) => {
    setPage(1);
    setSelectedSource(source);
  };

  const hasFilters = Boolean(debouncedSearch) || selectedSource !== 'ALL';
  const hasMore = items.length < total;

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedSource('ALL');
    setPage(1);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-4xl">
            AI Updates
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted sm:text-base">
            Curated headlines from AI research blogs, tech publications, and Hacker News —
            always linking directly to the original source.
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-muted">
            <Clock className="h-3.5 w-3.5 text-theme-accent-strong" aria-hidden="true" />
            <span>Last updated: {formatLastUpdated(lastUpdated)}</span>
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Link
            href="/admin/news"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-surface-alt px-4 py-2 text-sm font-semibold text-text transition hover:border-theme-accent-strong"
          >
            <Settings className="h-4 w-4 text-icon" aria-hidden="true" />
            <span>Manage News</span>
          </Link>
        )}
      </div>

      {/* Search & Source Filters */}
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-border bg-surface-alt/50 p-4 sm:p-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-icon"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search AI news headlines or summaries..."
            aria-label="Search AI news"
            className="w-full rounded-xl border border-border bg-surface py-2.5 pr-10 pl-10 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-icon hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by news source">
          <button
            type="button"
            onClick={() => handleSourceSelect('ALL')}
            aria-pressed={selectedSource === 'ALL'}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              selectedSource === 'ALL'
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-surface text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
            }`}
          >
            All Sources
          </button>

          {sources.map((sourceName) => {
            const active = selectedSource === sourceName;
            return (
              <button
                key={sourceName}
                type="button"
                onClick={() => handleSourceSelect(sourceName)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-surface text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
                }`}
              >
                {sourceName}
              </button>
            );
          })}
        </div>
      </div>

      {/* News Grid */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-80 animate-pulse rounded-2xl border border-border bg-surface-alt"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-accent/50 bg-accent/15 p-8 text-center">
          <p className="text-sm font-semibold text-accent">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-10 text-center">
          <Newspaper className="mx-auto h-9 w-9 text-icon" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-text">
            {hasFilters ? 'No AI news items match your filter' : 'No AI news collected yet'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {hasFilters
              ? 'Try clearing your search term or choosing a different source.'
              : 'Fresh AI articles will appear here after the next scheduled or manual ingestion run.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const sourceLabel = item.sourceName || 'Source';
              const relativeDate = formatRelativeDate(item.publishedAt, item.createdAt);
              const safeHref =
                item.sourceUrl &&
                (item.sourceUrl.startsWith('https://') ||
                  item.sourceUrl.startsWith('http://'))
                  ? item.sourceUrl
                  : null;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
                >
                  <div>
                    <NewsCardImage coverUrl={item.coverUrl} title={item.title} />

                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                            {sourceLabel}
                          </span>
                          {item.pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-2 py-0.5 text-xs font-semibold text-highlight-foreground">
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              Pinned
                            </span>
                          )}
                        </div>
                        {relativeDate && (
                          <span className="text-xs text-text-muted">{relativeDate}</span>
                        )}
                      </div>

                      <h2 className="mt-3 line-clamp-2 text-base font-bold text-text">
                        {item.title}
                      </h2>

                      {item.excerpt && (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">
                          {item.excerpt}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-border px-5 py-3.5">
                    {safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-theme-accent-strong hover:underline"
                      >
                        <span>Read at {sourceLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-text-muted">Source link unavailable</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={loadingMore}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-text transition hover:border-theme-accent-strong hover:bg-theme-accent-soft hover:text-theme-accent-strong disabled:opacity-50"
              >
                {loadingMore ? 'Loading more...' : `Load more (${total - items.length} remaining)`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

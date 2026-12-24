'use client';

import { ArrowRight, ExternalLink, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { NewsItem, NewsListResponse, PostSummary } from '@/types/content';

function formatPostDate(dateString: string | null, fallbackString: string): string {
  const date = new Date(dateString ?? fallbackString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function LatestPostsSection() {
  const [blogPosts, setBlogPosts] = useState<PostSummary[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function loadLatest() {
      const [postsResult, newsResult] = await Promise.allSettled([
        apiFetch<{ posts: PostSummary[] }>('/posts?type=BLOG&limit=3'),
        apiFetch<NewsListResponse>('/news?page=1&pageSize=3'),
      ]);

      if (!active) {
        return;
      }

      const postsOk = postsResult.status === 'fulfilled';
      const newsOk = newsResult.status === 'fulfilled';

      setBlogPosts(postsOk ? postsResult.value.posts : []);
      setNewsItems(newsOk ? newsResult.value.items : []);
      setError(!postsOk && !newsOk);
      setLoading(false);
    }

    void loadLatest();
    return () => {
      active = false;
    };
  }, []);

  const hasContent = blogPosts.length > 0 || newsItems.length > 0;

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
              Latest Posts &amp; AI Updates
            </h2>
            <p className="mt-1 text-sm text-text-muted sm:text-base">
              Recent placement write-ups and AI updates highlights.
            </p>
          </div>

          <Link
            href="/futurescope"
            className="inline-flex items-center gap-1 text-sm font-semibold text-theme-accent-strong hover:underline"
          >
            <span>Visit AI Updates</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-44 animate-pulse rounded-2xl border border-border bg-surface-alt p-5"
              />
            ))}
          </div>
        ) : !hasContent ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-8 text-center">
            <Newspaper className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text">
              {error ? 'Unable to load latest posts right now' : 'No posts published yet'}
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {error
                ? 'Start the backend API server and refresh to see recent articles.'
                : 'New placement blog articles and AI updates will appear here as soon as they are published.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {newsItems.length > 0 && (
              <div className="grid gap-4 md:grid-cols-3">
                {newsItems.map((item) => {
                  const formattedDate = formatPostDate(item.publishedAt, item.createdAt);
                  const sourceLabel = item.sourceName || 'AI News';
                  const safeHref =
                    item.sourceUrl &&
                    (item.sourceUrl.startsWith('https://') ||
                      item.sourceUrl.startsWith('http://'))
                      ? item.sourceUrl
                      : null;

                  const cardBody = (
                    <>
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                            {sourceLabel}
                          </span>
                          {formattedDate && (
                            <span className="text-xs text-text-muted">{formattedDate}</span>
                          )}
                        </div>

                        <h3 className="mt-3 line-clamp-2 text-base font-semibold text-text group-hover:text-theme-accent-strong">
                          {item.title}
                        </h3>

                        {item.excerpt && (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">
                            {item.excerpt}
                          </p>
                        )}
                      </div>

                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong">
                        <span>Read at {sourceLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </>
                  );

                  return safeHref ? (
                    <a
                      key={item.id}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
                    >
                      {cardBody}
                    </a>
                  ) : (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
                    >
                      {cardBody}
                    </div>
                  );
                })}
              </div>
            )}

            {blogPosts.length > 0 && (
              <div className="grid gap-4 md:grid-cols-3">
                {blogPosts.map((post) => {
                  const formattedDate = formatPostDate(post.publishedAt, post.createdAt);

                  return (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-text">
                            Blog
                          </span>
                          {formattedDate && (
                            <span className="text-xs text-text-muted">
                              {formattedDate}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 line-clamp-2 text-base font-semibold text-text group-hover:text-theme-accent-strong">
                          {post.title}
                        </h3>

                        {post.excerpt && (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong">
                        <span>Read post</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

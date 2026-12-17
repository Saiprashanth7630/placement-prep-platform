'use client';

import { ArrowRight, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { PostSummary } from '@/types/content';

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
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function loadLatestPosts() {
      try {
        const data = await apiFetch<{ posts: PostSummary[] }>('/posts?limit=3');
        if (active) {
          setPosts(data.posts);
          setError(false);
        }
      } catch {
        if (active) {
          setPosts([]);
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadLatestPosts();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
              Latest Posts &amp; AI Updates
            </h2>
            <p className="mt-1 text-sm text-text-muted sm:text-base">
              Recent placement write-ups and Futurescope AI news highlights.
            </p>
          </div>

          <Link
            href="/futurescope"
            className="inline-flex items-center gap-1 text-sm font-semibold text-theme-accent-strong hover:underline"
          >
            <span>Visit Futurescope</span>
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
        ) : posts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-8 text-center">
            <Newspaper className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text">
              {error ? 'Unable to load latest posts right now' : 'No posts published yet'}
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {error
                ? 'Start the backend API server and refresh to see recent articles.'
                : 'New placement blog articles and Futurescope AI updates will appear here as soon as they are published.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {posts.map((post) => {
              const formattedDate = formatPostDate(post.publishedAt, post.createdAt);
              const badgeLabel = post.type === 'AI_NEWS' ? 'AI News' : 'Blog';

              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          post.type === 'AI_NEWS'
                            ? 'bg-theme-accent-soft text-theme-accent-strong'
                            : 'bg-surface-alt text-text'
                        }`}
                      >
                        {badgeLabel}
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
    </section>
  );
}

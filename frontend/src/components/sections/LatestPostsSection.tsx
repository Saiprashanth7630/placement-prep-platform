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
    <section className="border-t border-slate-200/80 dark:border-slate-800/80">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Latest Posts &amp; AI Updates
            </h2>
            <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Recent placement write-ups and Futurescope AI news highlights.
            </p>
          </div>

          <Link
            href="/futurescope"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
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
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <Newspaper className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {error ? 'Unable to load latest posts right now' : 'No posts published yet'}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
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
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          post.type === 'AI_NEWS'
                            ? 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        }`}
                      >
                        {badgeLabel}
                      </span>
                      {formattedDate && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formattedDate}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                      {post.title}
                    </h3>

                    {post.excerpt && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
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

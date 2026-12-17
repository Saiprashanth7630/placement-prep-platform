'use client';

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  Lock,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ApiError, apiFetch } from '@/lib/api';
import type { RoundDetail, RoundSummary } from '@/types/content';

interface RoundGuideViewProps {
  slug: string;
}

function formatUpdatedDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function RoundGuideView({ slug }: RoundGuideViewProps) {
  const [round, setRound] = useState<RoundDetail | null>(null);
  const [allRounds, setAllRounds] = useState<RoundSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    async function loadRoundData() {
      const [roundResult, listResult] = await Promise.allSettled([
        apiFetch<{ round: RoundDetail }>(`/rounds/${encodeURIComponent(slug)}`),
        apiFetch<{ rounds: RoundSummary[] }>('/rounds'),
      ]);

      if (!active) {
        return;
      }

      if (listResult.status === 'fulfilled') {
        setAllRounds(listResult.value.rounds);
      }

      if (roundResult.status === 'fulfilled') {
        setRound(roundResult.value.round);
      } else {
        const err = roundResult.reason;
        setRound(null);
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to load this round guide.'
          );
        }
      }

      setLoading(false);
    }

    void loadRoundData();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="h-5 w-48 animate-pulse rounded bg-surface-alt" />
        <div className="mt-6 h-10 w-3/4 animate-pulse rounded-lg bg-surface-alt" />
        <div className="mt-3 h-5 w-full animate-pulse rounded bg-surface-alt" />
        <div className="mt-8 h-80 animate-pulse rounded-2xl border border-border bg-surface-alt" />
      </section>
    );
  }

  if (notFound || errorMessage || !round) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
          <BookOpen className="mx-auto h-10 w-10 text-icon" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-text">
            {notFound ? 'Placement round not found' : 'Could not load round guide'}
          </h1>
          <p className="mt-2 text-sm text-text-muted sm:text-base">
            {notFound
              ? `We couldn't find a published placement guide for "${slug}".`
              : errorMessage ?? 'Please make sure the backend server is running and try again.'}
          </p>

          {allRounds.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {allRounds.map((item) => (
                <Link
                  key={item.id}
                  href={`/placement/${item.slug}`}
                  className="rounded-lg border border-border bg-surface-alt/50 px-3.5 py-2 text-sm font-medium text-text transition hover:border-primary hover:text-primary"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-theme-accent-strong hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const currentIndex = allRounds.findIndex((item) => item.slug === round.slug);
  const prevRound = currentIndex > 0 ? allRounds[currentIndex - 1] : undefined;
  const nextRound =
    currentIndex >= 0 && currentIndex < allRounds.length - 1
      ? allRounds[currentIndex + 1]
      : undefined;
  const updatedDate = formatUpdatedDate(round.updatedAt);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm">
        <Link href="/" className="text-text-muted hover:text-theme-accent-strong">
          Home
        </Link>
        <span className="text-text-muted">/</span>
        <span className="text-text-muted">Placement Prep</span>
        <span className="text-text-muted">/</span>
        <span className="truncate font-medium text-text">
          {round.name}
        </span>
      </nav>

      {/* Round switcher pills */}
      {allRounds.length > 0 && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {allRounds.map((item) => {
            const active = item.slug === round.slug;
            return (
              <Link
                key={item.id}
                href={`/placement/${item.slug}`}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-theme-accent-soft text-theme-accent-strong ring-1 ring-theme-accent-strong'
                    : 'border border-border bg-surface text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </div>
      )}

      {/* Header */}
      <header className="mt-6 rounded-2xl border border-border bg-gradient-to-br from-surface-alt/70 via-surface to-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-theme-accent-soft px-3 py-1 text-xs font-semibold text-theme-accent-strong">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Placement Guide
          </span>

          {updatedDate && (
            <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
              <Calendar className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
              Updated {updatedDate}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-text sm:text-4xl">
          {round.name}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-text-muted sm:text-lg">
          {round.summary}
        </p>
      </header>

      {/* Guide Markdown Content */}
      <section className="mt-6 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <MarkdownRenderer content={round.content} />
      </section>

      {/* Related Resources */}
      <section className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text">
              Related Resources
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Downloadable sheets and prep material linked to {round.name}.
            </p>
          </div>
          <Link
            href="/resources"
            className="shrink-0 text-sm font-semibold text-theme-accent-strong hover:underline"
          >
            All resources
          </Link>
        </div>

        {round.resources.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-6 text-center">
            <FileText className="mx-auto h-7 w-7 text-icon" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-text">
              No resources linked to this round yet
            </p>
            <p className="mt-1 text-sm text-text-muted">
              Check the{' '}
              <Link
                href="/resources"
                className="font-medium text-theme-accent-strong hover:underline"
              >
                Resources page
              </Link>{' '}
              for downloadable prep packs as they are uploaded.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {round.resources.map((resource) => (
              <Link
                key={resource.id}
                href="/resources"
                className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                    {resource.category}
                  </span>
                  {resource.requiresLogin && (
                    <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                      <Lock className="h-3 w-3 text-icon" aria-hidden="true" />
                      Login required
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-base font-semibold text-text group-hover:text-theme-accent-strong">
                  {resource.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-text-muted">
                  {resource.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Previous / Next Round Navigation */}
      {(prevRound || nextRound) && (
        <nav
          aria-label="Round navigation"
          className="mt-10 grid gap-3 border-t border-border pt-6 sm:grid-cols-2"
        >
          <div>
            {prevRound && (
              <Link
                href={`/placement/${prevRound.slug}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 transition hover:border-theme-accent-strong"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-icon" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">Previous round</p>
                  <p className="truncate text-sm font-semibold text-text">
                    {prevRound.name}
                  </p>
                </div>
              </Link>
            )}
          </div>
          <div>
            {nextRound && (
              <Link
                href={`/placement/${nextRound.slug}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-right transition hover:border-theme-accent-strong"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-text-muted">Next round</p>
                  <p className="truncate text-sm font-semibold text-text">
                    {nextRound.name}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-icon" aria-hidden="true" />
              </Link>
            )}
          </div>
        </nav>
      )}
    </article>
  );
}

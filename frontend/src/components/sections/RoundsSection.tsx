'use client';

import { ArrowRight, Compass } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { RoundSummary } from '@/types/content';

export function RoundsSection() {
  const [rounds, setRounds] = useState<RoundSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function loadRounds() {
      try {
        const data = await apiFetch<{ rounds: RoundSummary[] }>('/rounds');
        if (active) {
          setRounds(data.rounds);
          setError(false);
        }
      } catch {
        if (active) {
          setRounds([]);
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadRounds();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="rounds"
      className="border-t border-border bg-surface-alt/40"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
              Placement Rounds
            </h2>
            <p className="mt-1 text-sm text-text-muted sm:text-base">
              Jump directly to the round you are preparing for next.
            </p>
          </div>
          <Link
            href="/placement/oa"
            className="inline-flex items-center gap-1 text-sm font-semibold text-theme-accent-strong hover:underline"
          >
            <span>Explore all guides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-40 animate-pulse rounded-2xl border border-border bg-surface p-5"
              />
            ))}
          </div>
        ) : rounds.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
            <Compass className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text">
              {error ? 'Unable to load placement rounds right now' : 'No placement rounds published yet'}
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {error
                ? 'Please make sure the backend server is running and refresh the page.'
                : 'Round guides for OA, GD, Technical, and HR interviews will appear here soon.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rounds.map((round, index) => (
              <Link
                key={round.id}
                href={`/placement/${round.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
              >
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-theme-accent-soft text-xs font-bold text-theme-accent-strong">
                    0{index + 1}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-text group-hover:text-theme-accent-strong">
                    {round.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">
                    {round.summary}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong">
                  <span>Open guide</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

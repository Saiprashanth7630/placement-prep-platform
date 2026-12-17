'use client';

import {
  ArrowLeft,
  Building2,
  Calendar,
  Lightbulb,
  MessageSquareText,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { COMPANY_TYPE_LABELS } from '@/components/sections/CompaniesDirectory';
import { MarkdownRenderer } from '@/components/ui/MarkdownRenderer';
import { ApiError, apiFetch } from '@/lib/api';
import type { CompanyDetail } from '@/types/content';

interface CompanyDetailViewProps {
  slug: string;
}

function DifficultyBadge({ difficulty }: { difficulty: number }) {
  const clamped = Math.max(1, Math.min(5, difficulty));
  const colorClass =
    clamped >= 4
      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
      : clamped === 3
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${colorClass}`}>
      <span>Difficulty {clamped}/5</span>
    </span>
  );
}

function CompanyHeaderLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [imgError, setImgError] = useState(false);

  if (logoUrl && !imgError) {
    return (
      <Image
        src={logoUrl}
        alt={`${name} logo`}
        width={64}
        height={64}
        unoptimized
        onError={() => setImgError(true)}
        className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-contain p-1.5 dark:border-slate-700"
      />
    );
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-lg font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
      {initials || 'C'}
    </span>
  );
}

export function CompanyDetailView({ slug }: CompanyDetailViewProps) {
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    async function loadCompany() {
      try {
        const data = await apiFetch<{ company: CompanyDetail }>(
          `/companies/${encodeURIComponent(slug)}`
        );
        if (active) {
          setCompany(data.company);
        }
      } catch (err) {
        if (active) {
          setCompany(null);
          if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
            setNotFound(true);
          } else {
            setErrorMessage(
              err instanceof Error ? err.message : 'Unable to load company details.'
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCompany();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 h-36 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </section>
    );
  }

  if (notFound || errorMessage || !company) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 sm:p-12 dark:border-slate-800 dark:bg-slate-900/60">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
            {notFound ? 'Company not found' : 'Could not load company'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            {notFound
              ? `We couldn't find a published company page for "${slug}".`
              : errorMessage ?? 'Please check that the backend is running and try again.'}
          </p>
          <div className="mt-6">
            <Link
              href="/companies"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Companies</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm">
        <Link href="/" className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          Home
        </Link>
        <span className="text-slate-400">/</span>
        <Link
          href="/companies"
          className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          Companies
        </Link>
        <span className="text-slate-400">/</span>
        <span className="truncate font-medium text-slate-900 dark:text-white">
          {company.name}
        </span>
      </nav>

      {/* Company header */}
      <header className="mt-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white p-6 sm:p-8 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <CompanyHeaderLogo name={company.name} logoUrl={company.logoUrl} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {COMPANY_TYPE_LABELS[company.type]}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {company.experiences.length}{' '}
                {company.experiences.length === 1 ? 'experience' : 'experiences'}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {company.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {company.summary}
            </p>
          </div>
        </div>
      </header>

      {/* Experiences */}
      <section className="mt-8">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Interview Experiences
        </h2>

        {company.experiences.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <MessageSquareText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              No interview experiences added yet
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Experience breakdowns for {company.name} will show up here once published.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {company.experiences.map((exp) => (
              <div
                key={exp.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <h3 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                    {exp.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {exp.year && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {exp.year}
                      </span>
                    )}
                    <DifficultyBadge difficulty={exp.difficulty} />
                  </div>
                </div>

                <div className="mt-5 space-y-6">
                  <div>
                    <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                      Rounds &amp; Pattern
                    </h4>
                    <div className="mt-2">
                      <MarkdownRenderer content={exp.roundsInfo} />
                    </div>
                  </div>

                  {exp.questions && (
                    <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
                      <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                        Questions Asked
                      </h4>
                      <div className="mt-2">
                        <MarkdownRenderer content={exp.questions} />
                      </div>
                    </div>
                  )}

                  {exp.tips && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
                      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        <span>Preparation Tips</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                        {exp.tips}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800">
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to all companies</span>
        </Link>
      </div>
    </article>
  );
}

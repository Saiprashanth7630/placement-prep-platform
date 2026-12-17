'use client';

import {
  ArrowLeft,
  Building2,
  Calendar,
  Lightbulb,
  MessageSquareText,
  Star,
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

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong"
      aria-label={`Difficulty ${clamped} out of 5`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-3 w-3 ${
              star <= clamped ? 'fill-current text-theme-accent-strong' : 'opacity-30'
            }`}
          />
        ))}
      </span>
      <span>{clamped}/5</span>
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
        className="h-16 w-16 shrink-0 rounded-2xl border border-border bg-surface object-contain p-1.5"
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
    <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-surface-alt text-lg font-bold text-text">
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
        <div className="h-5 w-48 animate-pulse rounded bg-surface-alt" />
        <div className="mt-6 h-36 animate-pulse rounded-2xl bg-surface-alt" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface-alt" />
      </section>
    );
  }

  if (notFound || errorMessage || !company) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-border bg-surface p-8 sm:p-12">
          <Building2 className="mx-auto h-10 w-10 text-icon" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold text-text">
            {notFound ? 'Company not found' : 'Could not load company'}
          </h1>
          <p className="mt-2 text-sm text-text-muted sm:text-base">
            {notFound
              ? `We couldn't find a published company page for "${slug}".`
              : errorMessage ?? 'Please check that the backend is running and try again.'}
          </p>
          <div className="mt-6">
            <Link
              href="/companies"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-theme-accent-strong hover:underline"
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
        <Link href="/" className="text-text-muted hover:text-theme-accent-strong">
          Home
        </Link>
        <span className="text-text-muted">/</span>
        <Link href="/companies" className="text-text-muted hover:text-theme-accent-strong">
          Companies
        </Link>
        <span className="text-text-muted">/</span>
        <span className="truncate font-medium text-text">
          {company.name}
        </span>
      </nav>

      {/* Company header */}
      <header className="mt-6 rounded-2xl border border-border bg-gradient-to-br from-surface-alt/70 via-surface to-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <CompanyHeaderLogo name={company.name} logoUrl={company.logoUrl} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                {COMPANY_TYPE_LABELS[company.type]}
              </span>
              <span className="text-xs font-medium text-text-muted">
                {company.experiences.length}{' '}
                {company.experiences.length === 1 ? 'experience' : 'experiences'}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {company.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-text-muted sm:text-base">
              {company.summary}
            </p>
          </div>
        </div>
      </header>

      {/* Experiences */}
      <section className="mt-8">
        <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text">
          Interview Experiences
        </h2>

        {company.experiences.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-8 text-center">
            <MessageSquareText className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text">
              No interview experiences added yet
            </p>
            <p className="mt-1 text-sm text-text-muted">
              Experience breakdowns for {company.name} will show up here once published.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {company.experiences.map((exp) => (
              <div
                key={exp.id}
                className="rounded-2xl border border-border bg-surface p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <h3 className="text-lg font-bold text-text sm:text-xl">
                    {exp.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {exp.year && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-text">
                        <Calendar className="h-3 w-3 text-icon" aria-hidden="true" />
                        {exp.year}
                      </span>
                    )}
                    <DifficultyBadge difficulty={exp.difficulty} />
                  </div>
                </div>

                <div className="mt-5 space-y-6">
                  <div>
                    <h4 className="text-xs font-semibold tracking-wider text-text-muted uppercase">
                      Rounds &amp; Pattern
                    </h4>
                    <div className="mt-2">
                      <MarkdownRenderer content={exp.roundsInfo} />
                    </div>
                  </div>

                  {exp.questions && (
                    <div className="border-t border-border pt-5">
                      <h4 className="text-xs font-semibold tracking-wider text-text-muted uppercase">
                        Questions Asked
                      </h4>
                      <div className="mt-2">
                        <MarkdownRenderer content={exp.questions} />
                      </div>
                    </div>
                  )}

                  {exp.tips && (
                    <div className="rounded-xl border border-theme-accent/40 bg-theme-accent-soft p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-theme-accent-strong uppercase">
                        <Lightbulb className="h-4 w-4" aria-hidden="true" />
                        <span>Preparation Tips</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text">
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

      <div className="mt-10 border-t border-border pt-6">
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-theme-accent-strong hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to all companies</span>
        </Link>
      </div>
    </article>
  );
}

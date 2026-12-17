'use client';

import { ArrowRight, Building2, Search, Settings, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import type { CompanySummary, CompanyType } from '@/types/content';

const TYPE_OPTIONS: Array<{ value: 'ALL' | CompanyType; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PRODUCT', label: 'Product' },
  { value: 'SERVICE', label: 'Service' },
  { value: 'STARTUP', label: 'Startup' },
  { value: 'OTHER', label: 'Other' },
];

export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  PRODUCT: 'Product',
  SERVICE: 'Service',
  STARTUP: 'Startup',
  OTHER: 'Other',
};

function CompanyAvatar({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [imgError, setImgError] = useState(false);

  if (logoUrl && !imgError) {
    return (
      <Image
        src={logoUrl}
        alt={`${name} logo`}
        width={44}
        height={44}
        unoptimized
        onError={() => setImgError(true)}
        className="h-11 w-11 shrink-0 rounded-xl border border-border bg-surface object-contain p-1"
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
    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-sm font-bold text-text">
      {initials || 'C'}
    </span>
  );
}

export function CompaniesDirectory() {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedType, setSelectedType] = useState<'ALL' | CompanyType>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    async function loadCompanies() {
      const params = new URLSearchParams();
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }
      if (selectedType !== 'ALL') {
        params.set('type', selectedType);
      }

      const queryString = params.toString();
      const path = queryString ? `/companies?${queryString}` : '/companies';

      try {
        const data = await apiFetch<{ companies: CompanySummary[] }>(path);
        if (active) {
          setCompanies(data.companies);
        }
      } catch (err) {
        if (active) {
          setCompanies([]);
          setError(err instanceof Error ? err.message : 'Unable to load companies');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCompanies();
    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedType]);

  const hasFilters = Boolean(debouncedSearch) || selectedType !== 'ALL';

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedType('ALL');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-4xl">
            Companies &amp; Experiences
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted sm:text-base">
            Browse campus hiring patterns, interview rounds, asked questions, and preparation
            tips by company.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Link
            href="/admin/companies"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-surface-alt px-4 py-2 text-sm font-semibold text-text transition hover:border-primary"
          >
            <Settings className="h-4 w-4 text-icon" aria-hidden="true" />
            <span>Manage Companies</span>
          </Link>
        )}
      </div>

      {/* Search and type filter bar */}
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
            placeholder="Search companies by name or role details..."
            aria-label="Search companies"
            className="w-full rounded-xl border border-border bg-surface py-2.5 pr-10 pl-10 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-icon hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by company type">
          {TYPE_OPTIONS.map((option) => {
            const active = selectedType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSelectedType(option.value)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-surface text-text-muted hover:bg-surface-alt hover:text-text'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-48 animate-pulse rounded-2xl border border-border bg-surface-alt p-6"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-accent/50 bg-accent/15 p-8 text-center">
          <p className="text-sm font-semibold text-accent">{error}</p>
        </div>
      ) : companies.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface-alt/40 p-10 text-center">
          <Building2 className="mx-auto h-9 w-9 text-icon" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-text">
            {hasFilters ? 'No matching companies found' : 'No companies added yet'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {hasFilters
              ? 'Try clearing your search term or selecting a different company type.'
              : 'Company interview breakdowns and experiences will appear here once published.'}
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
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <Link
              key={company.id}
              href={`/companies/${company.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 transition hover:-translate-y-0.5 hover:border-theme-accent-strong hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <CompanyAvatar name={company.name} logoUrl={company.logoUrl} />
                  <span className="inline-flex rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                    {COMPANY_TYPE_LABELS[company.type]}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-text group-hover:text-theme-accent-strong">
                  {company.name}
                </h2>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-muted">
                  {company.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs font-medium text-text-muted">
                  {company.experienceCount}{' '}
                  {company.experienceCount === 1 ? 'experience' : 'experiences'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong">
                  <span>View details</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

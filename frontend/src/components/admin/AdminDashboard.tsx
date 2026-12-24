'use client';

import {
  ArrowRight,
  BookOpen,
  Building2,
  Download,
  FolderOpen,
  Newspaper,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  AdminOverviewStats,
  SignupDayPoint,
  SignupsRange,
  TopResourceStat,
} from '@/types/content';

const RANGE_OPTIONS: Array<{ value: SignupsRange; label: string }> = [
  { value: '7d', label: '7 days' },
  { value: '14d', label: '14 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

function formatShortDate(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function AdminDashboard() {
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [topResources, setTopResources] = useState<TopResourceStat[]>([]);
  const [signups, setSignups] = useState<SignupDayPoint[]>([]);
  const [range, setRange] = useState<SignupsRange>('30d');
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingChart, setLoadingChart] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingBase(true);
    setError(null);

    async function loadDashboardBase() {
      try {
        const [overviewData, topData] = await Promise.all([
          apiFetch<{ overview: AdminOverviewStats }>('/admin/stats/overview'),
          apiFetch<{ resources: TopResourceStat[] }>('/admin/stats/top-resources?limit=5'),
        ]);
        if (active) {
          setOverview(overviewData.overview);
          setTopResources(topData.resources);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load dashboard stats.');
        }
      } finally {
        if (active) {
          setLoadingBase(false);
        }
      }
    }

    void loadDashboardBase();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingChart(true);

    async function loadSignups() {
      try {
        const data = await apiFetch<{ range: SignupsRange; series: SignupDayPoint[] }>(
          `/admin/stats/signups?range=${range}`
        );
        if (active) {
          setSignups(data.series);
        }
      } catch {
        if (active) {
          setSignups([]);
        }
      } finally {
        if (active) {
          setLoadingChart(false);
        }
      }
    }

    void loadSignups();
    return () => {
      active = false;
    };
  }, [range]);

  const maxDailySignups = Math.max(1, ...signups.map((point) => point.count));
  const totalInRange = signups.reduce((sum, point) => sum + point.count, 0);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Platform metrics, signup trends, top downloads, and content management.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-accent/50 bg-accent/15 px-4 py-3 text-sm font-medium text-accent"
        >
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {loadingBase ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl border border-border bg-surface-alt"
            />
          ))}
        </div>
      ) : (
        overview && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
                <Users className="h-4 w-4 text-theme-accent-strong" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-theme-accent-strong">
                {overview.totalUsers}
              </p>
              <Link
                href="/admin/users"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong hover:underline"
              >
                <span>View all users</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total Downloads
                </span>
                <Download className="h-4 w-4 text-theme-accent-strong" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-theme-accent-strong">
                {overview.totalDownloads}
              </p>
              <Link
                href="/admin/resources"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-theme-accent-strong hover:underline"
              >
                <span>Manage resources</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New Users (7d)
                </span>
                <UserPlus className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-theme-accent-strong">
                {overview.newUsersLast7Days}
              </p>
              <p className="mt-2 text-xs text-text-muted">
                Last 7 days
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New Users (30d)
                </span>
                <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-theme-accent-strong">
                {overview.newUsersLast30Days}
              </p>
              <p className="mt-2 text-xs text-text-muted">
                Last 30 days
              </p>
            </div>
          </div>
        )
      )}

      {/* Chart + Top Resources */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Signups Per Day Chart */}
        <div className="rounded-2xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-text">
                Signups Per Day
              </h2>
              <p className="text-xs text-text-muted">
                {totalInRange} {totalInRange === 1 ? 'signup' : 'signups'} in the selected{' '}
                {range} window (UTC)
              </p>
            </div>

            <div className="flex gap-1 rounded-xl border border-border bg-surface-alt/50 p-1">
              {RANGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRange(option.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    range === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {loadingChart ? (
            <div className="mt-6 h-52 animate-pulse rounded-xl bg-surface-alt" />
          ) : signups.length === 0 ? (
            <div className="mt-6 flex h-52 items-center justify-center rounded-xl border border-dashed border-border text-sm text-text-muted">
              No signup data available.
            </div>
          ) : (
            <div className="mt-6">
              <div
                className="flex h-48 items-end gap-1 border-b border-border pb-2"
                role="img"
                aria-label={`Bar chart showing daily user signups over the last ${range}`}
              >
                {signups.map((point) => {
                  const heightPct =
                    point.count === 0
                      ? 4
                      : Math.max(10, Math.round((point.count / maxDailySignups) * 100));
                  return (
                    <div
                      key={point.date}
                      title={`${formatShortDate(point.date)}: ${point.count} ${
                        point.count === 1 ? 'signup' : 'signups'
                      }`}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end"
                    >
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[24px] rounded-t transition-colors ${
                          point.count > 0
                            ? 'bg-theme-accent group-hover:bg-theme-accent-strong'
                            : 'bg-surface-alt'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
                <span>{formatShortDate(signups[0]?.date ?? '')}</span>
                <span>Peak: {maxDailySignups} / day</span>
                <span>{formatShortDate(signups[signups.length - 1]?.date ?? '')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Top Resources */}
        <div className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-text">
              Top Downloaded Resources
            </h2>
            <Link
              href="/admin/resources"
              className="text-xs font-semibold text-theme-accent-strong hover:underline"
            >
              Manage
            </Link>
          </div>

          {loadingBase ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-surface-alt"
                />
              ))}
            </div>
          ) : topResources.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border p-6 text-center">
              <p className="text-sm text-text-muted">
                No resources uploaded yet.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {topResources.map((resource, index) => (
                <div
                  key={resource.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-alt/40 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text-muted">#{index + 1}</span>
                      <p className="truncate text-sm font-semibold text-text">
                        {resource.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {resource.category}
                      {!resource.published ? ' · Draft' : ''}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-theme-accent-soft px-2.5 py-1 text-xs font-bold text-theme-accent-strong">
                    <Download className="h-3 w-3" aria-hidden="true" />
                    {resource.downloadCount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Consolidated Content Management Shortcuts */}
      <div className="mt-8">
        <h2 className="border-l-4 border-theme-accent-strong pl-3 text-lg font-bold text-text">
          Content &amp; User Management
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/admin/rounds"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <BookOpen className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              Placement Rounds
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              {overview ? `${overview.totalRounds} guides` : 'Edit OA, GD, Technical, HR'}
            </p>
          </Link>

          <Link
            href="/admin/companies"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <Building2 className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              Companies
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              {overview ? `${overview.totalCompanies} companies` : 'Companies & experiences'}
            </p>
          </Link>

          <Link
            href="/admin/resources"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <FolderOpen className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              Resources
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              {overview ? `${overview.totalResources} uploaded files` : 'Upload & manage files'}
            </p>
          </Link>

          <Link
            href="/admin/users"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <Users className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              Users Directory
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              {overview ? `${overview.totalUsers} registered users` : 'View signed-up users'}
            </p>
          </Link>

          <Link
            href="/admin/settings"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <SlidersHorizontal className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              Site Settings
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              Edit home photo, bio &amp; links
            </p>
          </Link>

          <Link
            href="/admin/news"
            className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
          >
            <Newspaper className="h-6 w-6 text-theme-accent-strong" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-text group-hover:text-theme-accent-strong">
              AI Updates
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              Manage RSS/HN feeds, filters &amp; items
            </p>
          </Link>
        </div>
      </div>
    </section>
  );
}

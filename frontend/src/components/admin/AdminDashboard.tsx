'use client';

import {
  ArrowRight,
  BookOpen,
  Building2,
  Download,
  FolderOpen,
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Platform metrics, signup trends, top downloads, and content management.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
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
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        overview && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
                <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {overview.totalUsers}
              </p>
              <Link
                href="/admin/users"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <span>View all users</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total Downloads
                </span>
                <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {overview.totalDownloads}
              </p>
              <Link
                href="/admin/resources"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <span>Manage resources</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New Users (7d)
                </span>
                <UserPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {overview.newUsersLast7Days}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Last 7 days
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New Users (30d)
                </span>
                <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {overview.newUsersLast30Days}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Last 30 days
              </p>
            </div>
          </div>
        )
      )}

      {/* Chart + Top Resources */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Signups Per Day Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Signups Per Day
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {totalInRange} {totalInRange === 1 ? 'signup' : 'signups'} in the selected{' '}
                {range} window (UTC)
              </p>
            </div>

            <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
              {RANGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRange(option.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    range === option.value
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {loadingChart ? (
            <div className="mt-6 h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : signups.length === 0 ? (
            <div className="mt-6 flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No signup data available.
            </div>
          ) : (
            <div className="mt-6">
              <div
                className="flex h-48 items-end gap-1 border-b border-slate-200 pb-2 dark:border-slate-800"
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
                            ? 'bg-indigo-600 group-hover:bg-indigo-500 dark:bg-indigo-500 dark:group-hover:bg-indigo-400'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{formatShortDate(signups[0]?.date ?? '')}</span>
                <span>Peak: {maxDailySignups} / day</span>
                <span>{formatShortDate(signups[signups.length - 1]?.date ?? '')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Top Resources */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Top Downloaded Resources
            </h2>
            <Link
              href="/admin/resources"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage
            </Link>
          </div>

          {loadingBase ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : topResources.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No resources uploaded yet.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {topResources.map((resource, index) => (
                <div
                  key={resource.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{index + 1}</span>
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {resource.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {resource.category}
                      {!resource.published ? ' · Draft' : ''}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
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
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Content &amp; User Management
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/admin/rounds"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <BookOpen className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Placement Rounds
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {overview ? `${overview.totalRounds} guides` : 'Edit OA, GD, Technical, HR'}
            </p>
          </Link>

          <Link
            href="/admin/companies"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <Building2 className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Companies
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {overview ? `${overview.totalCompanies} companies` : 'Companies & experiences'}
            </p>
          </Link>

          <Link
            href="/admin/resources"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <FolderOpen className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Resources
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {overview ? `${overview.totalResources} uploaded files` : 'Upload & manage files'}
            </p>
          </Link>

          <Link
            href="/admin/users"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <Users className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Users Directory
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {overview ? `${overview.totalUsers} registered users` : 'View signed-up users'}
            </p>
          </Link>

          <Link
            href="/admin/settings"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <SlidersHorizontal className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Site Settings
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Edit home photo, bio &amp; links
            </p>
          </Link>
        </div>
      </div>
    </section>
  );
}

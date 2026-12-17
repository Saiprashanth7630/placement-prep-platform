'use client';

import {
  Download,
  FileArchive,
  FileText,
  FolderOpen,
  Lock,
  LogIn,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, apiFetch, downloadApiFile } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import type { ResourceItem, RoundSummary } from '@/types/content';

export function ResourcesDirectory() {
  const { user, isLoading: authLoading } = useAuth();
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [rounds, setRounds] = useState<RoundSummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedRoundId, setSelectedRoundId] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [loginPromptResourceId, setLoginPromptResourceId] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRounds() {
      try {
        const data = await apiFetch<{ rounds: RoundSummary[] }>('/rounds');
        if (active) {
          setRounds(data.rounds);
        }
      } catch {
        if (active) {
          setRounds([]);
        }
      }
    }

    void loadRounds();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    async function loadResources() {
      const params = new URLSearchParams();
      if (selectedCategory !== 'ALL') {
        params.set('category', selectedCategory);
      }
      if (selectedRoundId !== 'ALL') {
        params.set('roundId', selectedRoundId);
      }

      const queryString = params.toString();
      const path = queryString ? `/resources?${queryString}` : '/resources';

      try {
        const data = await apiFetch<{
          resources: ResourceItem[];
          categories: string[];
        }>(path);
        if (active) {
          setResources(data.resources);
          setCategories(data.categories);
        }
      } catch (err) {
        if (active) {
          setResources([]);
          setError(err instanceof Error ? err.message : 'Unable to load resources');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadResources();
    return () => {
      active = false;
    };
  }, [selectedCategory, selectedRoundId]);

  const handleDownload = async (resource: ResourceItem) => {
    setDownloadError(null);
    setLoginPromptResourceId(null);

    if (resource.requiresLogin && !user) {
      setLoginPromptResourceId(resource.id);
      return;
    }

    setDownloadingId(resource.id);
    try {
      const ext = resource.fileType.toLowerCase();
      const fallback = `${resource.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'resource'}.${ext}`;

      await downloadApiFile(`/resources/${resource.id}/download`, fallback);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setLoginPromptResourceId(resource.id);
      } else {
        setDownloadError(
          err instanceof Error ? err.message : 'Download failed. Please try again.'
        );
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const hasFilters = selectedCategory !== 'ALL' || selectedRoundId !== 'ALL';

  const clearFilters = () => {
    setSelectedCategory('ALL');
    setSelectedRoundId('ALL');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Study Resources
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Downloadable DSA sheets, aptitude notes, resume templates, and interview prep packs.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <Link
            href="/admin/resources"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 self-start rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-950"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>Manage Resources</span>
          </Link>
        )}
      </div>

      {/* Sign-in notice for logged-out visitors */}
      {!authLoading && !user && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Sign in with Google once to unlock all member-only resource downloads for free.
            </p>
          </div>
          <Link
            href="/login?next=/resources"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign in to download</span>
          </Link>
        </div>
      )}

      {downloadError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {downloadError}
        </div>
      )}

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            aria-pressed={selectedCategory === 'ALL'}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              selectedCategory === 'ALL'
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            All
          </button>

          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {rounds.length > 0 && (
          <div className="shrink-0">
            <label htmlFor="round-filter" className="sr-only">
              Filter by placement round
            </label>
            <select
              id="round-filter"
              value={selectedRoundId}
              onChange={(e) => setSelectedRoundId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-52 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="ALL">All placement rounds</option>
              {rounds.map((round) => (
                <option key={round.id} value={String(round.id)}>
                  {round.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Resource List */}
      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/60 dark:bg-red-950/30">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p>
        </div>
      ) : resources.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
          <FolderOpen className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            {hasFilters ? 'No resources match these filters' : 'No resources uploaded yet'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {hasFilters
              ? 'Try selecting a different category or placement round.'
              : 'Downloadable prep sheets and templates will appear here once published.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => {
            const isDownloading = downloadingId === resource.id;
            const needsSignIn = resource.requiresLogin && !user;
            const showInlinePrompt = loginPromptResourceId === resource.id;
            const FileIcon = resource.fileType === 'ZIP' ? FileArchive : FileText;

            return (
              <div
                key={resource.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {resource.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <FileIcon className="h-3 w-3" aria-hidden="true" />
                      {resource.fileType}
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                    {resource.title}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {resource.description}
                  </p>

                  {resource.round && (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      Round:{' '}
                      <Link
                        href={`/placement/${resource.round.slug}`}
                        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {resource.round.name}
                      </Link>
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  {showInlinePrompt ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center dark:border-amber-900/60 dark:bg-amber-950/30">
                      <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                        Sign in required to download this file.
                      </p>
                      <Link
                        href="/login?next=/resources"
                        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sign in with Google</span>
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleDownload(resource)}
                      disabled={isDownloading}
                      className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                        needsSignIn
                          ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600'
                      }`}
                    >
                      {needsSignIn ? (
                        <>
                          <Lock className="h-4 w-4" aria-hidden="true" />
                          <span>Sign in to Download</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" aria-hidden="true" />
                          <span>{isDownloading ? 'Downloading...' : 'Download'}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

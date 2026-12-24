'use client';

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Newspaper,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  Rss,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  AdminNewsItem,
  AdminNewsItemsResponse,
  IngestRunSummary,
  NewsConfigRecord,
  NewsSourceKind,
  NewsSourceRecord,
} from '@/types/content';

type ActiveTab = 'sources' | 'filters' | 'items';

interface SourceFormState {
  name: string;
  feedUrl: string;
  kind: NewsSourceKind;
  enabled: boolean;
}

const EMPTY_SOURCE_FORM: SourceFormState = {
  name: '',
  feedUrl: '',
  kind: 'RSS',
  enabled: true,
};

const inputClass =
  'w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none';

const labelClass = 'block text-xs font-semibold text-text-muted';

function formatTimestamp(value: string | null): string {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NewsAdminManager() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('sources');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Ingestion trigger state
  const [runningIngest, setRunningIngest] = useState(false);
  const [lastSummary, setLastSummary] = useState<IngestRunSummary | null>(null);

  // Sources state
  const [sources, setSources] = useState<NewsSourceRecord[]>([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [editingSourceId, setEditingSourceId] = useState<number | null>(null);
  const [sourceForm, setSourceForm] = useState<SourceFormState>(EMPTY_SOURCE_FORM);
  const [savingSource, setSavingSource] = useState(false);

  // Filters/config state
  const [config, setConfig] = useState<NewsConfigRecord | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

  // Items state
  const [items, setItems] = useState<AdminNewsItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsTotalPages, setItemsTotalPages] = useState(1);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemsSearchInput, setItemsSearchInput] = useState('');
  const [itemsSearch, setItemsSearch] = useState('');
  const [itemsStatus, setItemsStatus] = useState<'all' | 'published' | 'hidden'>('all');

  const loadSources = useCallback(async () => {
    setLoadingSources(true);
    try {
      const data = await apiFetch<{ sources: NewsSourceRecord[] }>('/admin/news/sources');
      setSources(data.sources);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load news sources.',
      });
    } finally {
      setLoadingSources(false);
    }
  }, []);

  const loadConfig = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const data = await apiFetch<{ config: NewsConfigRecord }>('/admin/news/config');
      setConfig(data.config);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load filter config.',
      });
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    try {
      const params = new URLSearchParams({
        page: String(itemsPage),
        pageSize: '15',
        status: itemsStatus,
      });
      if (itemsSearch) {
        params.set('search', itemsSearch);
      }

      const data = await apiFetch<AdminNewsItemsResponse>(
        `/admin/news/items?${params.toString()}`
      );
      setItems(data.items);
      setItemsTotalPages(data.pagination.totalPages);
      setItemsTotal(data.pagination.total);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load news items.',
      });
    } finally {
      setLoadingItems(false);
    }
  }, [itemsPage, itemsSearch, itemsStatus]);

  useEffect(() => {
    void Promise.all([loadSources(), loadConfig()]);
  }, [loadSources, loadConfig]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setItemsPage(1);
      setItemsSearch(itemsSearchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [itemsSearchInput]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleRunIngestion = async () => {
    setFeedback(null);
    setRunningIngest(true);
    try {
      const data = await apiFetch<{ summary: IngestRunSummary }>('/admin/news/run', {
        method: 'POST',
      });
      setLastSummary(data.summary);
      setFeedback({
        type: 'success',
        text: `Ingestion complete: ${data.summary.added} added, ${data.summary.skipped} skipped, ${data.summary.removed} removed.`,
      });
      await Promise.all([loadSources(), loadItems()]);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Ingestion failed.',
      });
    } finally {
      setRunningIngest(false);
    }
  };

  const resetSourceForm = () => {
    setEditingSourceId(null);
    setSourceForm(EMPTY_SOURCE_FORM);
  };

  const handleSourceSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSavingSource(true);

    try {
      const payload = {
        name: sourceForm.name.trim(),
        feedUrl: sourceForm.feedUrl.trim(),
        kind: sourceForm.kind,
        enabled: sourceForm.enabled,
      };

      if (editingSourceId !== null) {
        const data = await apiFetch<{ source: NewsSourceRecord }>(
          `/admin/news/sources/${editingSourceId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: `Updated source "${data.source.name}".` });
      } else {
        const data = await apiFetch<{ source: NewsSourceRecord }>('/admin/news/sources', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Added source "${data.source.name}".` });
      }

      resetSourceForm();
      await loadSources();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Could not save news source.',
      });
    } finally {
      setSavingSource(false);
    }
  };

  const handleEditSource = (source: NewsSourceRecord) => {
    setEditingSourceId(source.id);
    setSourceForm({
      name: source.name,
      feedUrl: source.feedUrl,
      kind: source.kind,
      enabled: source.enabled,
    });
    setFeedback(null);
  };

  const handleToggleSourceEnabled = async (source: NewsSourceRecord) => {
    setFeedback(null);
    try {
      await apiFetch<{ source: NewsSourceRecord }>(`/admin/news/sources/${source.id}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled: !source.enabled }),
      });
      await loadSources();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Could not update source.',
      });
    }
  };

  const handleDeleteSource = async (source: NewsSourceRecord) => {
    if (!window.confirm(`Delete news source "${source.name}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(`/admin/news/sources/${source.id}`, {
        method: 'DELETE',
      });
      if (editingSourceId === source.id) {
        resetSourceForm();
      }
      setFeedback({ type: 'success', text: `Deleted source "${source.name}".` });
      await loadSources();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete source.',
      });
    }
  };

  const handleSaveConfig = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!config) return;

    setFeedback(null);
    setSavingConfig(true);
    try {
      const data = await apiFetch<{ config: NewsConfigRecord }>('/admin/news/config', {
        method: 'PUT',
        body: JSON.stringify({
          includeKeywords: config.includeKeywords,
          excludeKeywords: config.excludeKeywords,
          maxAgeDays: Number(config.maxAgeDays),
          retentionDays: Number(config.retentionDays),
          maxPerSourcePerRun: Number(config.maxPerSourcePerRun),
        }),
      });
      setConfig(data.config);
      setFeedback({ type: 'success', text: 'Keyword filters and retention settings saved.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to save filter config.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleItemField = async (
    item: AdminNewsItem,
    field: 'published' | 'pinned'
  ) => {
    setFeedback(null);
    try {
      await apiFetch<{ item: AdminNewsItem }>(`/admin/news/items/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !item[field] }),
      });
      await loadItems();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to update news item.',
      });
    }
  };

  const handleDeleteItem = async (item: AdminNewsItem) => {
    if (!window.confirm(`Delete news item "${item.title}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(`/admin/news/items/${item.id}`, {
        method: 'DELETE',
      });
      setFeedback({ type: 'success', text: 'Deleted news item.' });
      await loadItems();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete news item.',
      });
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header + Run Ingestion Now */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Manage AI Updates
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Configure RSS/HN feeds, keyword filters, and curate ingested AI news items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/futurescope"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-surface-alt"
          >
            <span>View Public Page</span>
            <ExternalLink className="h-4 w-4 text-icon" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void handleRunIngestion()}
            disabled={runningIngest}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{runningIngest ? 'Running ingestion...' : 'Run ingestion now'}</span>
          </button>
        </div>
      </div>

      {/* Last Run Summary Card */}
      {lastSummary && (
        <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-5">
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase">Sources OK</p>
            <p className="mt-1 text-xl font-bold text-success">{lastSummary.sourcesOk}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase">Sources Failed</p>
            <p className="mt-1 text-xl font-bold text-accent">{lastSummary.sourcesFailed}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase">Added</p>
            <p className="mt-1 text-xl font-bold text-theme-accent-strong">{lastSummary.added}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase">Skipped</p>
            <p className="mt-1 text-xl font-bold text-text">{lastSummary.skipped}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase">Cleaned Up</p>
            <p className="mt-1 text-xl font-bold text-text-muted">{lastSummary.removed}</p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-success/50 bg-success/15 text-success'
              : 'border-accent/50 bg-accent/15 text-accent'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'sources'
              ? 'bg-theme-accent-soft text-theme-accent-strong ring-1 ring-theme-accent-strong'
              : 'text-text-muted hover:bg-surface-alt hover:text-text'
          }`}
        >
          <Rss className="h-4 w-4" aria-hidden="true" />
          <span>Sources ({sources.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('filters')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'filters'
              ? 'bg-theme-accent-soft text-theme-accent-strong ring-1 ring-theme-accent-strong'
              : 'text-text-muted hover:bg-surface-alt hover:text-text'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('items')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'items'
              ? 'bg-theme-accent-soft text-theme-accent-strong ring-1 ring-theme-accent-strong'
              : 'text-text-muted hover:bg-surface-alt hover:text-text'
          }`}
        >
          <Newspaper className="h-4 w-4" aria-hidden="true" />
          <span>Items ({itemsTotal})</span>
        </button>
      </div>

      {/* TAB 1: SOURCES */}
      {activeTab === 'sources' && (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <form
              onSubmit={handleSourceSubmit}
              className="rounded-2xl border border-border bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-text">
                  {editingSourceId !== null ? 'Edit Source' : 'Add News Source'}
                </h2>
                {editingSourceId !== null && (
                  <button
                    type="button"
                    onClick={resetSourceForm}
                    className="text-xs font-semibold text-text-muted hover:text-text"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="src-name" className={labelClass}>
                    Source Name
                  </label>
                  <input
                    id="src-name"
                    type="text"
                    required
                    value={sourceForm.name}
                    onChange={(e) =>
                      setSourceForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. OpenAI News"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>

                <div>
                  <label htmlFor="src-url" className={labelClass}>
                    Feed URL (https:// only)
                  </label>
                  <input
                    id="src-url"
                    type="url"
                    required
                    value={sourceForm.feedUrl}
                    onChange={(e) =>
                      setSourceForm((prev) => ({ ...prev, feedUrl: e.target.value }))
                    }
                    placeholder="https://example.com/feed.xml"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>

                <div>
                  <label htmlFor="src-kind" className={labelClass}>
                    Kind
                  </label>
                  <select
                    id="src-kind"
                    value={sourceForm.kind}
                    onChange={(e) =>
                      setSourceForm((prev) => ({
                        ...prev,
                        kind: e.target.value as NewsSourceKind,
                      }))
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="RSS">RSS / Atom</option>
                    <option value="HN">Hacker News API</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={sourceForm.enabled}
                    onChange={(e) =>
                      setSourceForm((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Enabled</span>
                </label>

                <button
                  type="submit"
                  disabled={savingSource}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {savingSource
                      ? 'Saving...'
                      : editingSourceId !== null
                        ? 'Save Source'
                        : 'Add Source'}
                  </span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              {loadingSources ? (
                <div className="space-y-3 p-6">
                  {[1, 2, 3, 4].map((item) => (
                    <div key={item} className="h-14 animate-pulse rounded-xl bg-surface-alt" />
                  ))}
                </div>
              ) : sources.length === 0 ? (
                <div className="p-8 text-center text-sm text-text-muted">
                  No news sources configured yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-surface-alt/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Kind</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Last Fetch</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {sources.map((source) => (
                        <tr key={source.id} className="hover:bg-theme-accent-soft">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-text">{source.name}</p>
                            <p className="max-w-xs truncate text-xs text-text-muted">
                              {source.feedUrl}
                            </p>
                            {source.lastError && (
                              <p className="mt-1 max-w-xs text-xs font-medium text-accent">
                                Error: {source.lastError}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs font-semibold text-text">
                              {source.kind}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => void handleToggleSourceEnabled(source)}
                                className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  source.enabled
                                    ? 'bg-success text-success-foreground'
                                    : 'bg-surface-alt text-text-muted'
                                }`}
                              >
                                {source.enabled ? 'Enabled' : 'Disabled'}
                              </button>
                              {source.lastStatus && (
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                                    source.lastStatus === 'ok'
                                      ? 'text-success'
                                      : 'text-accent'
                                  }`}
                                >
                                  {source.lastStatus === 'ok' ? (
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    <XCircle className="h-3 w-3" aria-hidden="true" />
                                  )}
                                  {source.lastStatus}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs text-text-muted">
                            {formatTimestamp(source.lastFetchedAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditSource(source)}
                                aria-label={`Edit ${source.name}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-text hover:bg-surface-alt"
                              >
                                <Pencil className="h-3 w-3 text-icon" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteSource(source)}
                                aria-label={`Delete ${source.name}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-accent/50 bg-surface px-2.5 py-1 text-xs font-semibold text-accent hover:bg-accent hover:text-accent-foreground"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FILTERS */}
      {activeTab === 'filters' && (
        <div className="mt-6 max-w-3xl">
          {loadingConfig || !config ? (
            <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface-alt" />
          ) : (
            <form
              onSubmit={handleSaveConfig}
              className="space-y-5 rounded-2xl border border-border bg-surface p-6"
            >
              <div>
                <label htmlFor="cfg-include" className={labelClass}>
                  Include Keywords (comma-separated, whole-word match)
                </label>
                <textarea
                  id="cfg-include"
                  required
                  rows={3}
                  value={config.includeKeywords}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev ? { ...prev, includeKeywords: e.target.value } : prev
                    )
                  }
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="cfg-exclude" className={labelClass}>
                  Exclude Keywords (comma-separated)
                </label>
                <textarea
                  id="cfg-exclude"
                  rows={2}
                  value={config.excludeKeywords}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev ? { ...prev, excludeKeywords: e.target.value } : prev
                    )
                  }
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="cfg-max-age" className={labelClass}>
                    Max Age (days, 1–90)
                  </label>
                  <input
                    id="cfg-max-age"
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={config.maxAgeDays}
                    onChange={(e) =>
                      setConfig((prev) =>
                        prev ? { ...prev, maxAgeDays: Number(e.target.value) } : prev
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </div>

                <div>
                  <label htmlFor="cfg-retention" className={labelClass}>
                    Retention (days, 7–365)
                  </label>
                  <input
                    id="cfg-retention"
                    type="number"
                    min={7}
                    max={365}
                    required
                    value={config.retentionDays}
                    onChange={(e) =>
                      setConfig((prev) =>
                        prev ? { ...prev, retentionDays: Number(e.target.value) } : prev
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </div>

                <div>
                  <label htmlFor="cfg-max-per-source" className={labelClass}>
                    Max / Source / Run (1–50)
                  </label>
                  <input
                    id="cfg-max-per-source"
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={config.maxPerSourcePerRun}
                    onChange={(e) =>
                      setConfig((prev) =>
                        prev
                          ? { ...prev, maxPerSourcePerRun: Number(e.target.value) }
                          : prev
                      )
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-border pt-4">
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{savingConfig ? 'Saving...' : 'Save Filters'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: ITEMS */}
      {activeTab === 'items' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                value={itemsSearchInput}
                onChange={(e) => setItemsSearchInput(e.target.value)}
                placeholder="Search ingested items..."
                aria-label="Search news items"
                className="w-full rounded-xl border border-border bg-surface py-2 pr-9 pl-10 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none"
              />
              {itemsSearchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setItemsSearchInput('');
                    setItemsSearch('');
                    setItemsPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-icon hover:text-text"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex gap-2">
              {(['all', 'published', 'hidden'] as const).map((statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => {
                    setItemsPage(1);
                    setItemsStatus(statusOption);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    itemsStatus === statusOption
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-surface text-text-muted hover:bg-surface-alt hover:text-text'
                  }`}
                >
                  {statusOption}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            {loadingItems ? (
              <div className="space-y-3 p-6">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="h-16 animate-pulse rounded-xl bg-surface-alt" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="p-10 text-center text-sm text-text-muted">
                No AI news items found. Click &ldquo;Run ingestion now&rdquo; to fetch fresh stories.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-theme-accent-soft sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-theme-accent-soft px-2.5 py-0.5 text-xs font-semibold text-theme-accent-strong">
                          {item.sourceName || 'Source'}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            item.published
                              ? 'bg-success text-success-foreground'
                              : 'bg-surface-alt text-text-muted'
                          }`}
                        >
                          {item.published ? 'Visible' : 'Hidden'}
                        </span>
                        {item.pinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-2 py-0.5 text-xs font-semibold text-highlight-foreground">
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            Pinned
                          </span>
                        )}
                        <span className="text-xs text-text-muted">
                          {formatTimestamp(item.publishedAt ?? item.createdAt)}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm font-bold text-text">{item.title}</p>
                      {item.excerpt && (
                        <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                          {item.excerpt}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {item.sourceUrl && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open original article"
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleToggleItemField(item, 'pinned')}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                      >
                        {item.pinned ? (
                          <>
                            <PinOff className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                            <span>Unpin</span>
                          </>
                        ) : (
                          <>
                            <Pin className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                            <span>Pin</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleItemField(item, 'published')}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                      >
                        {item.published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                            <span>Show</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-accent/50 bg-surface px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-accent-foreground"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingItems && itemsTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <p className="text-xs text-text-muted">
                  Page {itemsPage} of {itemsTotalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setItemsPage((p) => Math.max(1, p - 1))}
                    disabled={itemsPage <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemsPage((p) => Math.min(itemsTotalPages, p + 1))}
                    disabled={itemsPage >= itemsTotalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt disabled:opacity-50"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

'use client';

import { BookOpen, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import type { AdminRoundRecord } from '@/types/content';

interface RoundFormState {
  name: string;
  slug: string;
  orderIndex: number;
  summary: string;
  content: string;
  published: boolean;
}

const EMPTY_ROUND_FORM: RoundFormState = {
  name: '',
  slug: '',
  orderIndex: 0,
  summary: '',
  content: '',
  published: true,
};

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500';

const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300';

export function RoundsAdminManager() {
  const [rounds, setRounds] = useState<AdminRoundRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<RoundFormState>(EMPTY_ROUND_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadRounds = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ rounds: AdminRoundRecord[] }>('/admin/rounds');
      setRounds(data.rounds);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load rounds.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRounds();
  }, [loadRounds]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_ROUND_FORM);
    setSlugTouched(false);
  };

  const handleNameChange = (name: string) => {
    setForm((prev) => ({
      ...prev,
      name,
      slug: editingId === null && !slugTouched ? toSlug(name) : prev.slug,
    }));
  };

  const handleEdit = (round: AdminRoundRecord) => {
    setEditingId(round.id);
    setSlugTouched(true);
    setForm({
      name: round.name,
      slug: round.slug,
      orderIndex: round.orderIndex,
      summary: round.summary,
      content: round.content,
      published: round.published,
    });
    setFeedback(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        orderIndex: Number(form.orderIndex),
        summary: form.summary.trim(),
        content: form.content.trim(),
        published: form.published,
      };

      if (editingId !== null) {
        const data = await apiFetch<{ round: AdminRoundRecord }>(
          `/admin/rounds/${editingId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: `Updated "${data.round.name}".` });
      } else {
        const data = await apiFetch<{ round: AdminRoundRecord }>('/admin/rounds', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Created "${data.round.name}".` });
      }

      resetForm();
      await loadRounds();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Could not save round.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (round: AdminRoundRecord) => {
    if (!window.confirm(`Delete placement round "${round.name}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(`/admin/rounds/${round.id}`, {
        method: 'DELETE',
      });
      setFeedback({ type: 'success', text: `Deleted "${round.name}".` });
      if (editingId === round.id) {
        resetForm();
      }
      await loadRounds();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete round.',
      });
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Manage Placement Rounds
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create or edit Markdown guides for OA, GD, Technical, and HR rounds.
          </p>
        </div>

        <Link
          href="/placement/oa"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>View Round Guides</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId !== null ? 'Edit Round' : 'Add New Round'}
              </h2>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="round-name" className={labelClass}>
                  Round Name
                </label>
                <input
                  id="round-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. System Design Round"
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="round-slug" className={labelClass}>
                    Slug
                  </label>
                  <input
                    id="round-slug"
                    type="text"
                    required
                    pattern="[a-z0-9-]+"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    placeholder="e.g. oa"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>

                <div>
                  <label htmlFor="round-order" className={labelClass}>
                    Order Index
                  </label>
                  <input
                    id="round-order"
                    type="number"
                    min={0}
                    required
                    value={form.orderIndex}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        orderIndex: Number(e.target.value),
                      }))
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="round-summary" className={labelClass}>
                  Summary
                </label>
                <textarea
                  id="round-summary"
                  required
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="Short description shown on cards and page header..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="round-content" className={labelClass}>
                  Guide Content (Markdown)
                </label>
                <textarea
                  id="round-content"
                  required
                  rows={8}
                  value={form.content}
                  onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="## What It Is..."
                  className={`mt-1 font-mono text-xs ${inputClass}`}
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, published: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Published on public site</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saving
                    ? 'Saving...'
                    : editingId !== null
                      ? 'Save Round Changes'
                      : 'Create Round'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* List */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Rounds ({rounds.length})
            </h2>

            {loading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : rounds.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                <BookOpen className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  No rounds found.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {rounds.map((round) => (
                  <div
                    key={round.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            #{round.orderIndex}
                          </span>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {round.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              round.published
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {round.published ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                          /{round.slug} · {round.summary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {round.published && (
                          <Link
                            href={`/placement/${round.slug}`}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            View
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEdit(round)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(round)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

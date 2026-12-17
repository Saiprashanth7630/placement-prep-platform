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
  'w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none';

const labelClass = 'block text-xs font-semibold text-text-muted';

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
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Manage Placement Rounds
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Create or edit Markdown guides for OA, GD, Technical, and HR rounds.
          </p>
        </div>

        <Link
          href="/placement/oa"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text transition hover:bg-surface-alt"
        >
          <span>View Round Guides</span>
          <ExternalLink className="h-4 w-4 text-icon" aria-hidden="true" />
        </Link>
      </div>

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

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-text">
                {editingId !== null ? 'Edit Round' : 'Add New Round'}
              </h2>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-text-muted hover:text-text"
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

              <label className="flex items-center gap-2.5 text-sm text-text">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, published: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <span>Published on public site</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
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
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-lg font-bold text-text">
              Rounds ({rounds.length})
            </h2>

            {loading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-surface-alt"
                  />
                ))}
              </div>
            ) : rounds.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-text-muted">
                  No rounds found.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {rounds.map((round) => (
                  <div
                    key={round.id}
                    className="rounded-xl border border-border bg-surface-alt/40 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-surface-alt px-1.5 py-0.5 text-xs font-bold text-text">
                            #{round.orderIndex}
                          </span>
                          <h3 className="text-base font-bold text-text">
                            {round.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              round.published
                                ? 'bg-success text-success-foreground'
                                : 'bg-highlight text-highlight-foreground'
                            }`}
                          >
                            {round.published ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                          /{round.slug} · {round.summary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {round.published && (
                          <Link
                            href={`/placement/${round.slug}`}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                          >
                            View
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEdit(round)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                        >
                          <Pencil className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(round)}
                          className="inline-flex items-center gap-1 rounded-lg border border-accent/50 bg-surface px-2.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-accent-foreground"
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

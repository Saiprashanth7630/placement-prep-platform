'use client';

import { put } from '@vercel/blob/client';
import {
  ExternalLink,
  FolderOpen,
  Lock,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  AdminResourceRecord,
  ResourceUploadTicket,
  RoundSummary,
} from '@/types/content';

interface ResourceFormState {
  title: string;
  category: string;
  description: string;
  roundId: string;
  requiresLogin: boolean;
  published: boolean;
}

const EMPTY_FORM: ResourceFormState = {
  title: '',
  category: 'DSA',
  description: '',
  roundId: '',
  requiresLogin: true,
  published: true,
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.zip', '.docx'];

const inputClass =
  'w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none';

const labelClass = 'block text-xs font-semibold text-text-muted';

/** Sends the file straight from the browser to Blob storage and returns its stored path. */
async function uploadResourceFile(
  file: File,
  onProgress: (percentage: number) => void
): Promise<string> {
  const ticket = await apiFetch<ResourceUploadTicket>('/admin/resources/upload-token', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, size: file.size }),
  });

  // The SDK throttles progress events, so one can still arrive after put() resolves
  let uploading = true;
  try {
    await put(ticket.pathname, file, {
      access: 'private',
      token: ticket.token,
      contentType: ticket.contentType,
      onUploadProgress: ({ percentage }) => {
        if (uploading) {
          onProgress(Math.round(percentage));
        }
      },
    });
  } catch (error) {
    console.error('Resource file upload failed:', error);
    throw new Error('The file could not be uploaded to storage. Please try again.');
  } finally {
    uploading = false;
  }

  return ticket.pathname;
}

export function ResourcesAdminManager() {
  const [resources, setResources] = useState<AdminResourceRecord[]>([]);
  const [rounds, setRounds] = useState<RoundSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ResourceFormState>(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resourcesData, roundsData] = await Promise.all([
        apiFetch<{ resources: AdminResourceRecord[] }>('/admin/resources'),
        apiFetch<{ rounds: RoundSummary[] }>('/rounds'),
      ]);
      setResources(resourcesData.resources);
      setRounds(roundsData.rounds);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load resources.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setFeedback({
        type: 'error',
        text: 'Only PDF, ZIP, and DOCX files are allowed.',
      });
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({
        type: 'error',
        text: 'File size must be 10 MB or smaller.',
      });
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    setFeedback(null);
    setSelectedFile(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (editingId === null && !selectedFile) {
      setFeedback({
        type: 'error',
        text: 'Please choose a PDF, ZIP, or DOCX file to upload.',
      });
      return;
    }

    setSaving(true);
    try {
      let pathname: string | undefined;
      if (selectedFile) {
        setUploadProgress(0);
        pathname = await uploadResourceFile(selectedFile, setUploadProgress);
        setUploadProgress(null);
      }

      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        roundId: form.roundId ? Number(form.roundId) : null,
        requiresLogin: form.requiresLogin,
        published: form.published,
        ...(pathname ? { pathname } : {}),
      };

      if (editingId !== null) {
        const data = await apiFetch<{ resource: AdminResourceRecord }>(
          `/admin/resources/${editingId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: `Updated "${data.resource.title}".` });
      } else {
        const data = await apiFetch<{ resource: AdminResourceRecord }>('/admin/resources', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Uploaded "${data.resource.title}".` });
      }

      resetForm();
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not save resource.',
      });
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const handleEdit = (resource: AdminResourceRecord) => {
    setEditingId(resource.id);
    setForm({
      title: resource.title,
      category: resource.category,
      description: resource.description,
      roundId: resource.roundId ? String(resource.roundId) : '',
      requiresLogin: resource.requiresLogin,
      published: resource.published,
    });
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFeedback(null);
  };

  const handleDelete = async (resource: AdminResourceRecord) => {
    if (!window.confirm(`Delete resource "${resource.title}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(`/admin/resources/${resource.id}`, {
        method: 'DELETE',
      });
      setFeedback({ type: 'success', text: `Deleted "${resource.title}".` });
      if (editingId === resource.id) {
        resetForm();
      }
      await loadData();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete resource.',
      });
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Manage Resources
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Upload PDF, ZIP, or DOCX study materials (max 10 MB) and manage access rules.
          </p>
        </div>

        <Link
          href="/resources"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text transition hover:bg-surface-alt"
        >
          <span>View Public Page</span>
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
        {/* Left: Upload / Edit Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-text">
                {editingId !== null ? 'Edit Resource' : 'Upload New Resource'}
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
                <label htmlFor="res-title" className={labelClass}>
                  Title
                </label>
                <input
                  id="res-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Top 75 DSA Patterns Cheat Sheet"
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="res-category" className={labelClass}>
                    Category
                  </label>
                  <input
                    id="res-category"
                    type="text"
                    required
                    list="resource-category-suggestions"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="DSA, Aptitude, Resume, HR..."
                    className={`mt-1 ${inputClass}`}
                  />
                  <datalist id="resource-category-suggestions">
                    <option value="DSA" />
                    <option value="Aptitude" />
                    <option value="Resume" />
                    <option value="HR" />
                    <option value="CS Fundamentals" />
                  </datalist>
                </div>

                <div>
                  <label htmlFor="res-round" className={labelClass}>
                    Related Round (optional)
                  </label>
                  <select
                    id="res-round"
                    value={form.roundId}
                    onChange={(e) => setForm((prev) => ({ ...prev, roundId: e.target.value }))}
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="">None</option>
                    {rounds.map((round) => (
                      <option key={round.id} value={String(round.id)}>
                        {round.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="res-description" className={labelClass}>
                  Description
                </label>
                <textarea
                  id="res-description"
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="What's inside this resource and how to use it..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="res-file" className={labelClass}>
                  {editingId !== null
                    ? 'Replace File (optional · PDF, ZIP, DOCX · max 10 MB)'
                    : 'File (PDF, ZIP, DOCX · max 10 MB)'}
                </label>
                <input
                  ref={fileInputRef}
                  id="res-file"
                  type="file"
                  accept=".pdf,.zip,.docx,application/pdf,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  className="mt-1 block w-full text-sm text-text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary-foreground hover:file:opacity-90"
                />
                {selectedFile && (
                  <p className="mt-1 text-xs text-text-muted">
                    Selected: {selectedFile.name} (
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={form.requiresLogin}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, requiresLogin: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>Require Google login to download</span>
                </label>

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
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {uploadProgress !== null
                    ? `Uploading file... ${uploadProgress}%`
                    : saving
                      ? 'Saving...'
                      : editingId !== null
                        ? 'Save Resource Changes'
                        : 'Upload Resource'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Existing Resources List */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="text-lg font-bold text-text">
              Resources ({resources.length})
            </h2>

            {loading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-surface-alt"
                  />
                ))}
              </div>
            ) : resources.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
                <FolderOpen className="mx-auto h-8 w-8 text-icon" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-text-muted">
                  No resources uploaded yet. Upload your first PDF, ZIP, or DOCX file.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {resources.map((resource) => (
                  <div
                    key={resource.id}
                    className="rounded-xl border border-border bg-surface-alt/40 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-text">
                            {resource.title}
                          </h3>
                          <span className="rounded-full bg-theme-accent-soft px-2 py-0.5 text-xs font-semibold text-theme-accent-strong">
                            {resource.category}
                          </span>
                          <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs font-medium text-text">
                            {resource.fileType}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              resource.published
                                ? 'bg-success text-success-foreground'
                                : 'bg-accent text-accent-foreground'
                            }`}
                          >
                            {resource.published ? 'Published' : 'Draft'}
                          </span>
                          {resource.requiresLogin && (
                            <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                              <Lock className="h-3 w-3 text-icon" aria-hidden="true" />
                              Login required
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-text-muted">
                          {resource.downloadCount}{' '}
                          {resource.downloadCount === 1 ? 'download' : 'downloads'}
                          {resource.round ? ` · ${resource.round.name}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(resource)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt"
                        >
                          <Pencil className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(resource)}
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

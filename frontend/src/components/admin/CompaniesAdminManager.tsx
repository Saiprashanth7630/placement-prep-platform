'use client';

import {
  Building2,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { COMPANY_TYPE_LABELS } from '@/components/sections/CompaniesDirectory';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  AdminCompanyDetail,
  AdminCompanyRecord,
  CompanyExperience,
  CompanyType,
} from '@/types/content';

interface CompanyFormState {
  name: string;
  slug: string;
  type: CompanyType;
  logoUrl: string;
  summary: string;
  published: boolean;
}

interface ExperienceFormState {
  title: string;
  year: string;
  difficulty: number;
  roundsInfo: string;
  questions: string;
  tips: string;
}

const EMPTY_COMPANY_FORM: CompanyFormState = {
  name: '',
  slug: '',
  type: 'PRODUCT',
  logoUrl: '',
  summary: '',
  published: true,
};

const EMPTY_EXPERIENCE_FORM: ExperienceFormState = {
  title: '',
  year: '',
  difficulty: 3,
  roundsInfo: '',
  questions: '',
  tips: '',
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

export function CompaniesAdminManager() {
  const [companies, setCompanies] = useState<AdminCompanyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Company form state
  const [editingCompanyId, setEditingCompanyId] = useState<number | null>(null);
  const [companyForm, setCompanyForm] = useState<CompanyFormState>(EMPTY_COMPANY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [savingCompany, setSavingCompany] = useState(false);

  // Selected company & experience management state
  const [selectedCompany, setSelectedCompany] = useState<AdminCompanyDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [editingExperienceId, setEditingExperienceId] = useState<number | null>(null);
  const [experienceForm, setExperienceForm] =
    useState<ExperienceFormState>(EMPTY_EXPERIENCE_FORM);
  const [savingExperience, setSavingExperience] = useState(false);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ companies: AdminCompanyRecord[] }>('/admin/companies');
      setCompanies(data.companies);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load companies.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCompanyDetail = useCallback(async (companyId: number) => {
    setLoadingDetail(true);
    try {
      const data = await apiFetch<{ company: AdminCompanyDetail }>(
        `/admin/companies/${companyId}`
      );
      setSelectedCompany(data.company);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to load company experiences.',
      });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  const resetCompanyForm = () => {
    setEditingCompanyId(null);
    setCompanyForm(EMPTY_COMPANY_FORM);
    setSlugTouched(false);
  };

  const handleCompanyNameChange = (name: string) => {
    setCompanyForm((prev) => ({
      ...prev,
      name,
      slug: editingCompanyId === null && !slugTouched ? toSlug(name) : prev.slug,
    }));
  };

  const handleCompanySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSavingCompany(true);

    try {
      const payload = {
        name: companyForm.name.trim(),
        slug: companyForm.slug.trim(),
        type: companyForm.type,
        logoUrl: companyForm.logoUrl.trim() || null,
        summary: companyForm.summary.trim(),
        published: companyForm.published,
      };

      if (editingCompanyId !== null) {
        const data = await apiFetch<{ company: AdminCompanyRecord }>(
          `/admin/companies/${editingCompanyId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: `Updated "${data.company.name}".` });
        if (selectedCompany?.id === editingCompanyId) {
          await loadCompanyDetail(editingCompanyId);
        }
      } else {
        const data = await apiFetch<{ company: AdminCompanyRecord }>('/admin/companies', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setFeedback({ type: 'success', text: `Created "${data.company.name}".` });
        await loadCompanyDetail(data.company.id);
      }

      resetCompanyForm();
      await loadCompanies();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Could not save company.',
      });
    } finally {
      setSavingCompany(false);
    }
  };

  const handleEditCompany = (company: AdminCompanyRecord) => {
    setEditingCompanyId(company.id);
    setSlugTouched(true);
    setCompanyForm({
      name: company.name,
      slug: company.slug,
      type: company.type,
      logoUrl: company.logoUrl ?? '',
      summary: company.summary,
      published: company.published,
    });
    setFeedback(null);
  };

  const handleDeleteCompany = async (company: AdminCompanyRecord) => {
    if (!window.confirm(`Delete "${company.name}" and all its experiences?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(`/admin/companies/${company.id}`, {
        method: 'DELETE',
      });
      setFeedback({ type: 'success', text: `Deleted "${company.name}".` });
      if (editingCompanyId === company.id) {
        resetCompanyForm();
      }
      if (selectedCompany?.id === company.id) {
        setSelectedCompany(null);
        setEditingExperienceId(null);
        setExperienceForm(EMPTY_EXPERIENCE_FORM);
      }
      await loadCompanies();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete company.',
      });
    }
  };

  const resetExperienceForm = () => {
    setEditingExperienceId(null);
    setExperienceForm(EMPTY_EXPERIENCE_FORM);
  };

  const handleEditExperience = (exp: CompanyExperience) => {
    setEditingExperienceId(exp.id);
    setExperienceForm({
      title: exp.title,
      year: exp.year ? String(exp.year) : '',
      difficulty: exp.difficulty,
      roundsInfo: exp.roundsInfo,
      questions: exp.questions ?? '',
      tips: exp.tips ?? '',
    });
    setFeedback(null);
  };

  const handleExperienceSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedCompany) {
      return;
    }

    setFeedback(null);
    setSavingExperience(true);

    try {
      const payload = {
        title: experienceForm.title.trim(),
        year: experienceForm.year.trim() ? Number(experienceForm.year) : null,
        difficulty: Number(experienceForm.difficulty),
        roundsInfo: experienceForm.roundsInfo.trim(),
        questions: experienceForm.questions.trim() || null,
        tips: experienceForm.tips.trim() || null,
      };

      if (editingExperienceId !== null) {
        await apiFetch<{ experience: CompanyExperience }>(
          `/admin/companies/${selectedCompany.id}/experiences/${editingExperienceId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: 'Updated experience entry.' });
      } else {
        await apiFetch<{ experience: CompanyExperience }>(
          `/admin/companies/${selectedCompany.id}/experiences`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          }
        );
        setFeedback({ type: 'success', text: 'Added experience entry.' });
      }

      resetExperienceForm();
      await Promise.all([loadCompanyDetail(selectedCompany.id), loadCompanies()]);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Could not save experience.',
      });
    } finally {
      setSavingExperience(false);
    }
  };

  const handleDeleteExperience = async (exp: CompanyExperience) => {
    if (!selectedCompany || !window.confirm(`Delete experience "${exp.title}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      await apiFetch<{ message: string }>(
        `/admin/companies/${selectedCompany.id}/experiences/${exp.id}`,
        { method: 'DELETE' }
      );
      setFeedback({ type: 'success', text: `Deleted "${exp.title}".` });
      if (editingExperienceId === exp.id) {
        resetExperienceForm();
      }
      await Promise.all([loadCompanyDetail(selectedCompany.id), loadCompanies()]);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof ApiError ? error.message : 'Failed to delete experience.',
      });
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Manage Companies &amp; Experiences
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Add companies, edit details, and publish interview experiences.
          </p>
        </div>

        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>View Public Page</span>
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
        {/* Left: Add/Edit Company Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCompanySubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingCompanyId !== null ? 'Edit Company' : 'Add New Company'}
              </h2>
              {editingCompanyId !== null && (
                <button
                  type="button"
                  onClick={resetCompanyForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="company-name" className={labelClass}>
                  Company Name
                </label>
                <input
                  id="company-name"
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) => handleCompanyNameChange(e.target.value)}
                  placeholder="e.g. Google"
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="company-slug" className={labelClass}>
                  Slug (URL identifier)
                </label>
                <input
                  id="company-slug"
                  type="text"
                  required
                  pattern="[a-z0-9-]+"
                  value={companyForm.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setCompanyForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="e.g. google"
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="company-type" className={labelClass}>
                    Type
                  </label>
                  <select
                    id="company-type"
                    value={companyForm.type}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({
                        ...prev,
                        type: e.target.value as CompanyType,
                      }))
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="PRODUCT">Product</option>
                    <option value="SERVICE">Service</option>
                    <option value="STARTUP">Startup</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="company-logo" className={labelClass}>
                    Logo URL (optional)
                  </label>
                  <input
                    id="company-logo"
                    type="url"
                    value={companyForm.logoUrl}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                    }
                    placeholder="https://..."
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="company-summary" className={labelClass}>
                  Summary
                </label>
                <textarea
                  id="company-summary"
                  required
                  rows={3}
                  value={companyForm.summary}
                  onChange={(e) =>
                    setCompanyForm((prev) => ({ ...prev, summary: e.target.value }))
                  }
                  placeholder="Short overview of hiring roles and focus areas..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={companyForm.published}
                  onChange={(e) =>
                    setCompanyForm((prev) => ({ ...prev, published: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Published on public site</span>
              </label>

              <button
                type="submit"
                disabled={savingCompany}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {savingCompany
                    ? 'Saving...'
                    : editingCompanyId !== null
                      ? 'Save Company Changes'
                      : 'Create Company'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Existing Companies List */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Companies ({companies.length})
            </h2>

            {loading ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : companies.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                <Building2 className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  No companies yet. Create your first company using the form.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {companies.map((company) => {
                  const isSelected = selectedCompany?.id === company.id;
                  return (
                    <div
                      key={company.id}
                      className={`rounded-xl border p-4 transition ${
                        isSelected
                          ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-700 dark:bg-indigo-950/20'
                          : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                              {company.name}
                            </h3>
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {COMPANY_TYPE_LABELS[company.type]}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                company.published
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              }`}
                            >
                              {company.published ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            /{company.slug} · {company.experienceCount}{' '}
                            {company.experienceCount === 1 ? 'experience' : 'experiences'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              resetExperienceForm();
                              void loadCompanyDetail(company.id);
                            }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300"
                          >
                            Experiences
                          </button>

                          {company.published && (
                            <Link
                              href={`/companies/${company.slug}`}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                              View
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => handleEditCompany(company)}
                            aria-label={`Edit ${company.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDeleteCompany(company)}
                            aria-label={`Delete ${company.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selected Company Experiences Manager */}
      {selectedCompany && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Experiences for {selectedCompany.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Add or edit interview rounds, questions (Markdown supported), and tips.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCompany(null);
                resetExperienceForm();
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            {/* Experience Form */}
            <form onSubmit={handleExperienceSubmit} className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingExperienceId !== null ? 'Edit Experience' : 'Add Experience'}
                </h3>
                {editingExperienceId !== null && (
                  <button
                    type="button"
                    onClick={resetExperienceForm}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="exp-title" className={labelClass}>
                  Title
                </label>
                <input
                  id="exp-title"
                  type="text"
                  required
                  value={experienceForm.title}
                  onChange={(e) =>
                    setExperienceForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. SDE-1 On-Campus Drive"
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="exp-difficulty" className={labelClass}>
                    Difficulty (1–5)
                  </label>
                  <select
                    id="exp-difficulty"
                    value={experienceForm.difficulty}
                    onChange={(e) =>
                      setExperienceForm((prev) => ({
                        ...prev,
                        difficulty: Number(e.target.value),
                      }))
                    }
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value={1}>1 - Very Easy</option>
                    <option value={2}>2 - Easy</option>
                    <option value={3}>3 - Medium</option>
                    <option value={4}>4 - Hard</option>
                    <option value={5}>5 - Very Hard</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="exp-year" className={labelClass}>
                    Year (optional)
                  </label>
                  <input
                    id="exp-year"
                    type="number"
                    min={2000}
                    max={2100}
                    value={experienceForm.year}
                    onChange={(e) =>
                      setExperienceForm((prev) => ({ ...prev, year: e.target.value }))
                    }
                    placeholder="e.g. 2026"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="exp-rounds" className={labelClass}>
                  Rounds &amp; Pattern (Markdown)
                </label>
                <textarea
                  id="exp-rounds"
                  required
                  rows={4}
                  value={experienceForm.roundsInfo}
                  onChange={(e) =>
                    setExperienceForm((prev) => ({ ...prev, roundsInfo: e.target.value }))
                  }
                  placeholder="- Round 1: Online Assessment (2 DSA problems)..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="exp-questions" className={labelClass}>
                  Questions Asked (Markdown, optional)
                </label>
                <textarea
                  id="exp-questions"
                  rows={3}
                  value={experienceForm.questions}
                  onChange={(e) =>
                    setExperienceForm((prev) => ({ ...prev, questions: e.target.value }))
                  }
                  placeholder="- Explain LRU Cache implementation..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="exp-tips" className={labelClass}>
                  Tips (optional)
                </label>
                <textarea
                  id="exp-tips"
                  rows={2}
                  value={experienceForm.tips}
                  onChange={(e) =>
                    setExperienceForm((prev) => ({ ...prev, tips: e.target.value }))
                  }
                  placeholder="Key advice for candidates..."
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              <button
                type="submit"
                disabled={savingExperience}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {savingExperience
                    ? 'Saving...'
                    : editingExperienceId !== null
                      ? 'Save Experience Changes'
                      : 'Add Experience'}
                </span>
              </button>
            </form>

            {/* Existing Experiences List */}
            <div className="lg:col-span-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Entries ({selectedCompany.experiences.length})
              </h3>

              {loadingDetail ? (
                <div className="mt-4 space-y-3">
                  {[1, 2].map((item) => (
                    <div
                      key={item}
                      className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : selectedCompany.experiences.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No experiences added for {selectedCompany.name} yet.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {selectedCompany.experiences.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {exp.title}
                          </h4>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            Difficulty {exp.difficulty}/5{exp.year ? ` · ${exp.year}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditExperience(exp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteExperience(exp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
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
      )}
    </section>
  );
}

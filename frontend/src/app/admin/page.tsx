import { ArrowRight, Building2, FolderOpen } from 'lucide-react';
import Link from 'next/link';

export default function AdminHomePage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        Admin Panel
      </h1>
      <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
        Manage platform content. Analytics and consolidated management arrive in Phase 6.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/companies"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <Building2 className="h-7 w-7 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
            Companies &amp; Experiences
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Create, edit, publish, and manage companies and their interview experience entries.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <span>Open manager</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/admin/resources"
          className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <FolderOpen className="h-7 w-7 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
            Resources &amp; Uploads
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Upload PDF, ZIP, or DOCX study packs, manage login gating, and track downloads.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <span>Open manager</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </section>
  );
}

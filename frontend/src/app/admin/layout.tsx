'use client';

import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Lock className="mx-auto h-10 w-10 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Please sign in with an administrator account to access this area.
          </p>
          <div className="mt-6">
            <Link
              href={`/login?next=${encodeURIComponent(pathname || '/admin')}`}
              className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (user.role !== 'ADMIN') {
    return (
      <section className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-8 dark:border-red-900/60 dark:bg-red-950/30">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            403 · Admin access required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Signed in as <span className="font-semibold">{user.email}</span>, which does not
            have admin permissions.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div>
      <div className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Admin Workspace</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/admin"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname === '/admin'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/admin/users"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/users')
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Users
            </Link>
            <Link
              href="/admin/rounds"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/rounds')
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Rounds
            </Link>
            <Link
              href="/admin/companies"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/companies')
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Companies
            </Link>
            <Link
              href="/admin/resources"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/resources')
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Resources
            </Link>
            <Link
              href="/admin/settings"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/settings')
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Settings
            </Link>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}

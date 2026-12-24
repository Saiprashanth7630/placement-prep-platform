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
        <div className="h-12 w-64 animate-pulse rounded-xl bg-surface-alt" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface-alt" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
          <Lock className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-text">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Please sign in with an administrator account to access this area.
          </p>
          <div className="mt-6">
            <Link
              href={`/login?next=${encodeURIComponent(pathname || '/admin')}`}
              className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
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
        <div className="rounded-2xl border border-accent/50 bg-accent/15 p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-accent" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-text">
            403 · Admin access required
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Signed in as <span className="font-semibold text-text">{user.email}</span>, which does not
            have admin permissions.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-text hover:bg-surface-alt"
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
      <div className="border-b border-border bg-surface-alt/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-text">
            <ShieldCheck className="h-4 w-4 text-theme-accent-strong" aria-hidden="true" />
            <span>Admin Workspace</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/admin"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname === '/admin'
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/admin/users"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/users')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              Users
            </Link>
            <Link
              href="/admin/rounds"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/rounds')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              Rounds
            </Link>
            <Link
              href="/admin/companies"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/companies')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              Companies
            </Link>
            <Link
              href="/admin/resources"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/resources')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              Resources
            </Link>
            <Link
              href="/admin/news"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/news')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
              }`}
            >
              News
            </Link>
            <Link
              href="/admin/settings"
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                pathname.startsWith('/admin/settings')
                  ? 'border-b-2 border-theme-accent-strong bg-theme-accent-soft text-theme-accent-strong'
                  : 'text-text-muted hover:bg-theme-accent-soft hover:text-theme-accent-strong'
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

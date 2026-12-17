'use client';

import { ChevronLeft, ChevronRight, Search, Users, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import type { AdminUserRecord, PaginatedUsersResponse } from '@/types/content';

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function UserCellAvatar({ user }: { user: AdminUserRecord }) {
  const [failed, setFailed] = useState(false);

  if (user.avatarUrl && !failed) {
    return (
      <Image
        src={user.avatarUrl}
        alt={user.name}
        width={32}
        height={32}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-8 w-8 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }

  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-alt text-xs font-semibold text-text">
      {initial}
    </span>
  );
}

export function AdminUsersTable() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 15;

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    async function loadUsers() {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }

      try {
        const data = await apiFetch<PaginatedUsersResponse>(
          `/admin/users?${params.toString()}`
        );
        if (active) {
          setUsers(data.users);
          setTotalPages(data.pagination.totalPages);
          setTotal(data.pagination.total);
        }
      } catch (err) {
        if (active) {
          setUsers([]);
          setError(err instanceof ApiError ? err.message : 'Failed to load users.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, [page, debouncedSearch]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="border-l-4 border-theme-accent-strong pl-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Users ({total})
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Registered users with sign-up date, last login, role, and downloads.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-icon"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search users"
            className="w-full rounded-xl border border-border bg-surface py-2 pr-9 pl-10 text-sm text-text placeholder:text-text-muted/70 focus:border-theme-accent-strong focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-icon hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-accent/50 bg-accent/15 px-4 py-3 text-sm font-medium text-accent"
        >
          {error}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-xl bg-surface-alt"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-9 w-9 text-icon" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text">
              {debouncedSearch ? 'No users match your search' : 'No registered users yet'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-alt/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Downloads</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-theme-accent-soft"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserCellAvatar user={user} />
                        <span className="font-semibold text-text">
                          {user.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-text-muted">
                      {user.email}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          user.role === 'ADMIN'
                            ? 'bg-theme-accent-soft text-theme-accent-strong'
                            : 'bg-surface-alt text-text'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-text-muted">
                      {user.downloadCount}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-text-muted">
                      {formatDateTime(user.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-text-muted">
                      {formatDateTime(user.lastLoginAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-xs text-text-muted">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt disabled:opacity-50"
              >
                <ChevronLeft className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-alt disabled:opacity-50"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5 text-icon" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

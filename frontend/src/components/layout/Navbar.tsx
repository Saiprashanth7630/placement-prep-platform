'use client';

import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import type { RoundSummary } from '@/types/content';

function UserAvatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={32}
        height={32}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-8 w-8 rounded-full border border-slate-200 object-cover dark:border-slate-700"
      />
    );
  }

  const initial = name.trim().charAt(0).toUpperCase() || 'U';
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
      {initial}
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const [rounds, setRounds] = useState<RoundSummary[]>([]);
  const [roundsLoading, setRoundsLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
      } finally {
        if (active) {
          setRoundsLoading(false);
        }
      }
    }

    void loadRounds();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setMobileMenuOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const isPlacementActive = pathname.startsWith('/placement');

  const navLinkClass = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      active
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            PP
          </span>
          <span>PlacementPrep</span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-1 md:flex">
          <Link href="/" className={navLinkClass(pathname === '/')}>
            Home
          </Link>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 ${navLinkClass(isPlacementActive)}`}
            >
              <span>Placement Prep</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute left-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                {roundsLoading ? (
                  <div className="space-y-1.5 p-2">
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className="h-7 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : rounds.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">
                    No rounds available
                  </p>
                ) : (
                  rounds.map((round) => {
                    const href = `/placement/${round.slug}`;
                    return (
                      <Link
                        key={round.id}
                        href={href}
                        role="menuitem"
                        className={`block rounded-lg px-3 py-2 text-sm transition ${
                          pathname === href
                            ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {round.name}
                      </Link>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <Link href="/companies" className={navLinkClass(pathname.startsWith('/companies'))}>
            Companies
          </Link>
          <Link href="/resources" className={navLinkClass(pathname.startsWith('/resources'))}>
            Resources
          </Link>
          <Link href="/futurescope" className={navLinkClass(pathname.startsWith('/futurescope'))}>
            Futurescope
          </Link>
          {user?.role === 'ADMIN' && (
            <Link href="/admin/companies" className={navLinkClass(pathname.startsWith('/admin'))}>
              Admin
            </Link>
          )}
        </div>

        {/* Desktop right actions */}
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {isLoading ? (
            <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
              <span className="max-w-[120px] truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col space-y-1">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>

            <div className="pt-2 pb-1">
              <p className="px-3 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Placement Prep
              </p>
              <div className="mt-1 flex flex-col space-y-1 pl-2">
                {roundsLoading ? (
                  <div className="space-y-1.5 px-3 py-1">
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className="h-6 animate-pulse rounded bg-slate-100 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                ) : rounds.length === 0 ? (
                  <p className="px-3 py-1.5 text-sm text-slate-500 dark:text-slate-400">
                    No rounds available
                  </p>
                ) : (
                  rounds.map((round) => {
                    const href = `/placement/${round.slug}`;
                    return (
                      <Link
                        key={round.id}
                        href={href}
                        className={navLinkClass(pathname === href)}
                      >
                        {round.name}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            <Link href="/companies" className={navLinkClass(pathname.startsWith('/companies'))}>
              Companies
            </Link>
            <Link href="/resources" className={navLinkClass(pathname.startsWith('/resources'))}>
              Resources
            </Link>
            <Link href="/futurescope" className={navLinkClass(pathname.startsWith('/futurescope'))}>
              Futurescope
            </Link>
            {user?.role === 'ADMIN' && (
              <Link href="/admin/companies" className={navLinkClass(pathname.startsWith('/admin'))}>
                Admin
              </Link>
            )}

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              {isLoading ? (
                <div className="h-10 w-full animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              ) : user ? (
                <div className="flex items-center justify-between gap-3 px-1">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="block w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-indigo-700"
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

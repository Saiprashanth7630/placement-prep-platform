'use client';

import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { useSiteSettings } from '@/providers/SiteSettingsProvider';

export function Footer() {
  const { settings } = useSiteSettings();

  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {siteConfig.brandName}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Campus placement guides, company experiences, resources, and AI updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
          <Link href="/placement/oa" className="hover:text-slate-900 dark:hover:text-white">
            Rounds
          </Link>
          <Link href="/companies" className="hover:text-slate-900 dark:hover:text-white">
            Companies
          </Link>
          <Link href="/resources" className="hover:text-slate-900 dark:hover:text-white">
            Resources
          </Link>
          <Link href="/futurescope" className="hover:text-slate-900 dark:hover:text-white">
            Futurescope
          </Link>
          {settings.youtubeUrl && (
            <a
              href={settings.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 dark:hover:text-white"
            >
              YouTube
            </a>
          )}
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Instagram
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}

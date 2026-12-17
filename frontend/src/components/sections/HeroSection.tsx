'use client';

import { ArrowRight, BookOpen } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  DEFAULT_PROFILE_PHOTO_URL,
  resolveSitePhotoUrl,
  siteConfig,
} from '@/config/site';
import { useSiteSettings } from '@/providers/SiteSettingsProvider';

export function HeroSection() {
  const { settings } = useSiteSettings();
  const { creator } = siteConfig;
  const resolvedPhotoUrl = resolveSitePhotoUrl(settings.photoUrl);
  const [imgSrc, setImgSrc] = useState(resolvedPhotoUrl);

  useEffect(() => {
    setImgSrc(resolvedPhotoUrl);
  }, [resolvedPhotoUrl]);

  return (
    <section className="border-b border-slate-200/80 bg-gradient-to-b from-indigo-50/70 via-white to-white dark:border-slate-800/80 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="flex flex-col items-center gap-8 text-center md:flex-row md:items-center md:justify-between md:text-left">
          <div className="order-2 max-w-2xl md:order-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900/80 dark:bg-indigo-950/70 dark:text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Placement Preparation
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
              Hi, I&apos;m {settings.displayName}.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {settings.tagline}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              <Link
                href={creator.primaryCta.href}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <span>{creator.primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href={creator.secondaryCta.href}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {creator.secondaryCta.label}
              </Link>
            </div>
          </div>

          <div className="order-1 shrink-0 md:order-2">
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-white shadow-lg ring-2 ring-indigo-500/20 sm:h-40 sm:w-40 lg:h-48 lg:w-48 dark:border-slate-900 dark:ring-indigo-400/30">
              <Image
                src={imgSrc}
                alt={`${settings.displayName} profile photo`}
                width={192}
                height={192}
                priority
                unoptimized
                onError={() => setImgSrc(DEFAULT_PROFILE_PHOTO_URL)}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

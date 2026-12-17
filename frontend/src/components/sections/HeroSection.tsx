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
    <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-surface-alt/60 via-background to-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-theme-accent-soft blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="flex flex-col items-center gap-8 text-center md:flex-row md:items-center md:justify-between md:text-left">
          <div className="order-2 max-w-2xl md:order-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-theme-accent/40 bg-theme-accent-soft px-3 py-1 text-xs font-semibold text-theme-accent-strong">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Placement Preparation
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-text sm:text-4xl lg:text-5xl">
              Hi, I&apos;m {settings.displayName}.
            </h1>

            <p className="mt-4 text-base leading-relaxed text-text-muted sm:text-lg">
              {settings.tagline}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              <Link
                href={creator.primaryCta.href}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                <span>{creator.primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href={creator.secondaryCta.href}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-text transition hover:bg-surface-alt"
              >
                {creator.secondaryCta.label}
              </Link>
            </div>
          </div>

          <div className="order-1 shrink-0 md:order-2">
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-surface shadow-lg ring-2 ring-theme-accent sm:h-40 sm:w-40 lg:h-48 lg:w-48">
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

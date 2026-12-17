'use client';

import { ExternalLink, Sparkles } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { useSiteSettings } from '@/providers/SiteSettingsProvider';

function YouTubeIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5a4.25 4.25 0 0 0 4.25 4.25h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5a4.25 4.25 0 0 0-4.25-4.25h-8.5zm4.25 3.25a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5zm5.5-2.1a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z" />
    </svg>
  );
}

export function AboutSection() {
  const { settings } = useSiteSettings();
  const { expectations } = siteConfig;
  const hasSocialLinks = Boolean(settings.youtubeUrl || settings.instagramUrl);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* About me & social links */}
        <div className="rounded-2xl border border-border bg-surface-alt/50 p-6 sm:p-8 lg:col-span-5">
          <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
            About Me &amp; This Site
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-text-muted sm:text-base">
            {settings.bio}
          </p>

          {hasSocialLinks && (
            <div className="mt-6">
              <p className="text-xs font-semibold tracking-wider text-text-muted uppercase">
                Follow Along
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                {settings.youtubeUrl && (
                  <a
                    href={settings.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-accent/50 bg-surface px-4 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent hover:text-accent-foreground"
                  >
                    <YouTubeIcon />
                    <span>YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                  </a>
                )}

                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-primary/50 bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                  >
                    <InstagramIcon />
                    <span>Instagram</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Purpose of the site */}
        <div className="lg:col-span-7">
          <h2 className="border-l-4 border-theme-accent-strong pl-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
            What You Can Expect
          </h2>
          <p className="mt-2 text-sm text-text-muted sm:text-base">
            Everything built around one goal: helping you clear campus placements with clarity.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {expectations.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-surface p-5 transition hover:border-theme-accent-strong"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-theme-accent-strong" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-text">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

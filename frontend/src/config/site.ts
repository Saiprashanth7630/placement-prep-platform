import type { SiteSettings } from '@/types/content';

export interface SiteExpectation {
  title: string;
  description: string;
}

export const DEFAULT_PROFILE_PHOTO_URL = '/images/creator-avatar.svg';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  displayName: 'Saiprashanth',
  tagline: 'Clear, structured campus placement prep—from Online Assessments to HR offers.',
  bio: 'I share practical placement strategies, interview breakdowns, and tech insights on Instagram and YouTube. This platform brings all of those guides, company experiences, and downloadable sheets together in one distraction-free place.',
  photoUrl: null,
  youtubeUrl: 'https://www.youtube.com',
  instagramUrl: 'https://www.instagram.com',
  updatedAt: '',
};

export function resolveSitePhotoUrl(photoUrl: string | null | undefined): string {
  const trimmed = photoUrl?.trim();
  if (!trimmed) {
    return DEFAULT_PROFILE_PHOTO_URL;
  }

  if (trimmed.startsWith('/api/')) {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? 'http://localhost:5000/api';
    const backendOrigin = apiBase.endsWith('/api') ? apiBase.slice(0, -4) : apiBase;
    return `${backendOrigin}${trimmed}`;
  }

  return trimmed;
}

export const siteConfig = {
  brandName: 'PlacementPrep',
  creator: {
    primaryCta: {
      label: 'Start Placement Prep',
      href: '/placement/oa',
    },
    secondaryCta: {
      label: 'Browse Resources',
      href: '/resources',
    },
  },
  expectations: [
    {
      title: 'Round-by-Round Guides',
      description:
        'Focused playbooks for OA, Group Discussion, Technical, and HR rounds with common pitfalls to avoid.',
    },
    {
      title: 'Company Experiences',
      description:
        'Real interview patterns, asked questions, difficulty ratings, and prep tips organized by company.',
    },
    {
      title: 'Downloadable Resources',
      description:
        'Curated DSA, aptitude, resume, and HR prep sheets unlocked for free with a quick Google sign-in.',
    },
    {
      title: 'Futurescope AI News',
      description:
        'Concise summaries of important AI and tech updates with direct links back to original sources.',
    },
  ] satisfies SiteExpectation[],
};

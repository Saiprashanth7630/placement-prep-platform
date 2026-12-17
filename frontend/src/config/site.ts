export interface SiteExpectation {
  title: string;
  description: string;
}

export const siteConfig = {
  brandName: 'PlacementPrep',
  creator: {
    name: 'Saiprashanth',
    // Replace with your real photo in frontend/public/images/ (e.g. '/images/me.jpg')
    photoUrl: '/images/creator-avatar.svg',
    hook: 'Clear, structured campus placement prep—from Online Assessments to HR offers.',
    primaryCta: {
      label: 'Start Placement Prep',
      href: '/placement/oa',
    },
    secondaryCta: {
      label: 'Browse Resources',
      href: '/resources',
    },
    about:
      'I share practical placement strategies, interview breakdowns, and tech insights on Instagram and YouTube. This platform brings all of those guides, company experiences, and downloadable sheets together in one distraction-free place.',
  },
  social: {
    youtubeUrl: 'https://www.youtube.com',
    youtubeHandle: 'YouTube',
    instagramUrl: 'https://www.instagram.com',
    instagramHandle: 'Instagram',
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

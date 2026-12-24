import { NewsSourceKind, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const rounds = [
  {
    slug: 'oa',
    name: 'Online Assessment (OA)',
    summary:
      'Timed coding, aptitude, and CS fundamentals screening tests used by companies to shortlist candidates.',
    content: `## What It Is
The Online Assessment (OA) is the first elimination round in most campus placement drives.

## What Is Tested
- Data Structures & Algorithms (1–3 coding problems)
- Quantitative Aptitude & Logical Reasoning
- CS Fundamentals MCQs (OS, DBMS, CN, OOP)

## How To Prepare
- Practice timed medium-level DSA problems on arrays, strings, trees, graphs, and DP.
- Revise core CS fundamentals and SQL queries.
- Take mock timed tests to manage speed and edge cases.

## Common Mistakes
- Spending too long on one hard problem instead of securing partial/full points on easier ones.
- Ignoring time/space complexity constraints and edge cases (empty inputs, large bounds).`,
    orderIndex: 1,
    published: true,
  },
  {
    slug: 'gd',
    name: 'Group Discussion (GD)',
    summary:
      'Collaborative communication round assessing structured thinking, clarity, listening skills, and teamwork.',
    content: `## What It Is
A Group Discussion (GD) evaluates how you articulate ideas, collaborate, and handle differing viewpoints in a small group.

## What Is Tested
- Clarity of thought and structured communication
- Active listening and respectful rebuttal
- Awareness of current tech, business, and general topics

## How To Prepare
- Use simple frameworks (e.g., Pros/Cons, PESTEL, Short-term vs Long-term).
- Practice summarizing key points concisely within 30–45 seconds.
- Stay updated on major technology and industry trends.

## Common Mistakes
- Interrupting or speaking over others aggressively.
- Speaking without structure or drifting off-topic.`,
    orderIndex: 2,
    published: true,
  },
  {
    slug: 'technical',
    name: 'Technical Interview',
    summary:
      '1-on-1 problem solving, live coding, project deep-dives, and CS fundamentals with engineers.',
    content: `## What It Is
Technical interviews evaluate your coding fluency, problem-solving approach, project ownership, and core computer science knowledge.

## What Is Tested
- Live coding and DSA problem solving
- Resume projects, architecture decisions, and trade-offs
- Core subjects: DBMS, OS, Computer Networks, OOP, and basic System Design

## How To Prepare
- Think aloud while solving problems: clarify constraints, start with brute force, then optimize.
- Know every line, technology choice, and challenge in your resume projects.
- Practice writing clean, bug-free code without heavy IDE reliance.

## Common Mistakes
- Jumping straight into coding without clarifying constraints or examples.
- Listing buzzwords on your resume that you cannot explain in depth.`,
    orderIndex: 3,
    published: true,
  },
  {
    slug: 'hr',
    name: 'HR Interview',
    summary:
      'Behavioral and culture-fit round evaluating motivation, self-awareness, and communication.',
    content: `## What It Is
The HR interview assesses your cultural fit, career goals, reliability, and genuine interest in the company and role.

## What Is Tested
- Behavioral stories (teamwork, conflict resolution, failure, leadership)
- Motivation for joining the company and role alignment
- Communication, honesty, and composure

## How To Prepare
- Prepare 4–5 authentic stories using the STAR method (Situation, Task, Action, Result).
- Research the company's products, culture, and recent milestones.
- Prepare thoughtful questions to ask the interviewer at the end.

## Common Mistakes
- Giving generic or memorized answers that sound robotic.
- Speaking negatively about past teammates, colleges, or internships.`,
    orderIndex: 4,
    published: true,
  },
];

const defaultSiteSettings = {
  displayName: 'Saiprashanth',
  tagline: 'Clear, structured campus placement prep—from Online Assessments to HR offers.',
  bio: 'I share practical placement strategies, interview breakdowns, and tech insights on Instagram and YouTube. This platform brings all of those guides, company experiences, and downloadable sheets together in one distraction-free place.',
  photoUrl: null as string | null,
  youtubeUrl: 'https://www.youtube.com',
  instagramUrl: 'https://www.instagram.com',
};

const defaultNewsConfig = {
  includeKeywords:
    'ai, artificial intelligence, llm, machine learning, gpt, claude, gemini, openai, anthropic, agent, agents, generative, neural, deep learning, robotics',
  excludeKeywords: 'sponsored, giveaway, discount, coupon, deal, sale',
  maxAgeDays: 14,
  retentionDays: 60,
  maxPerSourcePerRun: 20,
};

// Verified live RSS/Atom and HN API feeds (VentureBeat AI returned HTTP 429 HTML and was omitted)
const starterNewsSources: Array<{
  name: string;
  feedUrl: string;
  kind: NewsSourceKind;
}> = [
  {
    name: 'MIT Technology Review AI',
    feedUrl: 'https://www.technologyreview.com/topic/artificial-intelligence/feed',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'The Verge AI',
    feedUrl: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'TechCrunch AI',
    feedUrl: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'Hugging Face Blog',
    feedUrl: 'https://huggingface.co/blog/feed.xml',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'Google AI Blog',
    feedUrl: 'https://blog.google/technology/ai/rss/',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'arXiv cs.AI',
    feedUrl: 'https://rss.arxiv.org/rss/cs.AI',
    kind: NewsSourceKind.RSS,
  },
  {
    name: 'Hacker News AI',
    feedUrl: 'https://hn.algolia.com/api/v1/search_by_date?tags=story',
    kind: NewsSourceKind.HN,
  },
];

async function main(): Promise<void> {
  for (const round of rounds) {
    await prisma.round.upsert({
      where: { slug: round.slug },
      update: {
        name: round.name,
        summary: round.summary,
        content: round.content,
        orderIndex: round.orderIndex,
        published: round.published,
      },
      create: round,
    });
  }

  await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      ...defaultSiteSettings,
    },
  });

  await prisma.newsConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      ...defaultNewsConfig,
    },
  });

  for (const source of starterNewsSources) {
    await prisma.newsSource.upsert({
      where: { feedUrl: source.feedUrl },
      update: {},
      create: {
        name: source.name,
        feedUrl: source.feedUrl,
        kind: source.kind,
        enabled: true,
      },
    });
  }

  console.log(
    'Seeded 4 placement rounds, default SiteSettings (id=1), NewsConfig (id=1), and 7 starter NewsSources'
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

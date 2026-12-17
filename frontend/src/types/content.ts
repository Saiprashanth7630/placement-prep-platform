export type PostType = 'BLOG' | 'AI_NEWS';

export interface RoundSummary {
  id: number;
  slug: string;
  name: string;
  summary: string;
  orderIndex: number;
  updatedAt: string;
}

export interface RoundResourceSummary {
  id: number;
  title: string;
  description: string;
  category: string;
  requiresLogin: boolean;
  createdAt: string;
}

export interface RoundDetail extends RoundSummary {
  content: string;
  resources: RoundResourceSummary[];
}

export interface PostSummary {
  id: number;
  slug: string;
  type: PostType;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  sourceUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
}

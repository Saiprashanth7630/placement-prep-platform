export type PostType = 'BLOG' | 'AI_NEWS';

export type CompanyType = 'PRODUCT' | 'SERVICE' | 'STARTUP' | 'OTHER';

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

export interface CompanySummary {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
  type: CompanyType;
  summary: string;
  createdAt: string;
  experienceCount: number;
}

export interface CompanyExperience {
  id: number;
  companyId: number;
  title: string;
  roundsInfo: string;
  questions: string | null;
  tips: string | null;
  difficulty: number;
  year: number | null;
  createdAt: string;
}

export interface CompanyDetail {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
  type: CompanyType;
  summary: string;
  createdAt: string;
  experiences: CompanyExperience[];
}

export interface AdminCompanyRecord extends CompanySummary {
  published: boolean;
}

export interface AdminCompanyDetail extends AdminCompanyRecord {
  experiences: CompanyExperience[];
}

export interface ResourceRoundRef {
  id: number;
  slug: string;
  name: string;
}

export interface ResourceItem {
  id: number;
  title: string;
  description: string;
  category: string;
  fileType: string;
  roundId: number | null;
  round: ResourceRoundRef | null;
  requiresLogin: boolean;
  createdAt: string;
}

export interface AdminResourceRecord extends ResourceItem {
  fileUrl: string;
  published: boolean;
  downloadCount: number;
}

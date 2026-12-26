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

export interface ResourceUploadTicket {
  pathname: string;
  token: string;
  contentType: string;
}

export interface AdminRoundRecord extends RoundSummary {
  content: string;
  published: boolean;
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalDownloads: number;
  newUsersLast7Days: number;
  newUsersLast30Days: number;
  totalCompanies: number;
  totalResources: number;
  totalRounds: number;
}

export type SignupsRange = '7d' | '14d' | '30d' | '90d';

export interface SignupDayPoint {
  date: string;
  count: number;
}

export interface TopResourceStat {
  id: number;
  title: string;
  category: string;
  requiresLogin: boolean;
  published: boolean;
  downloadCount: number;
}

export interface AdminUserRecord {
  id: number;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  lastLoginAt: string;
  downloadCount: number;
}

export interface PaginatedUsersResponse {
  users: AdminUserRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SiteSettings {
  id: number;
  displayName: string;
  tagline: string;
  bio: string;
  photoUrl: string | null;
  youtubeUrl: string | null;
  instagramUrl: string | null;
  updatedAt: string;
}

export type NewsSourceKind = 'RSS' | 'HN';

export interface NewsItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  sourceUrl: string | null;
  sourceName: string | null;
  pinned: boolean;
  publishedAt: string | null;
  createdAt: string;
}

export interface NewsListResponse {
  items: NewsItem[];
  total: number;
  page: number;
  pageSize: number;
  lastUpdated: string | null;
}

export interface NewsSourceRecord {
  id: number;
  name: string;
  feedUrl: string;
  kind: NewsSourceKind;
  enabled: boolean;
  lastFetchedAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface NewsConfigRecord {
  id: number;
  includeKeywords: string;
  excludeKeywords: string;
  maxAgeDays: number;
  retentionDays: number;
  maxPerSourcePerRun: number;
}

export interface AdminNewsItem extends NewsItem {
  published: boolean;
  newsSourceId: number | null;
}

export interface AdminNewsItemsResponse {
  items: AdminNewsItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface IngestRunSummary {
  sourcesOk: number;
  sourcesFailed: number;
  added: number;
  skipped: number;
  removed: number;
}

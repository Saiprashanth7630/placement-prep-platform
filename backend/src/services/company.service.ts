import { CompanyType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import type {
  CreateCompanyInput,
  CreateExperienceInput,
  ListCompaniesQuery,
  UpdateCompanyInput,
  UpdateExperienceInput,
} from '../validators/company.validator';

export interface PublicCompanySummary {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
  type: CompanyType;
  summary: string;
  createdAt: Date;
  experienceCount: number;
}

export interface CompanyExperienceRecord {
  id: number;
  companyId: number;
  title: string;
  roundsInfo: string;
  questions: string | null;
  tips: string | null;
  difficulty: number;
  year: number | null;
  createdAt: Date;
}

export interface PublicCompanyDetail {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
  type: CompanyType;
  summary: string;
  createdAt: Date;
  experiences: CompanyExperienceRecord[];
}

export interface AdminCompanyRecord extends PublicCompanySummary {
  published: boolean;
}

export interface AdminCompanyDetail extends AdminCompanyRecord {
  experiences: CompanyExperienceRecord[];
}

function isPrismaKnownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

const EXPERIENCE_SELECT = {
  id: true,
  companyId: true,
  title: true,
  roundsInfo: true,
  questions: true,
  tips: true,
  difficulty: true,
  year: true,
  createdAt: true,
} as const;

export async function getPublishedCompanies(
  query: ListCompaniesQuery
): Promise<PublicCompanySummary[]> {
  const search = query.search?.trim();

  const companies = await prisma.company.findMany({
    where: {
      published: true,
      ...(query.type ? { type: query.type } : {}),
      ...(search
        ? {
            OR: [{ name: { contains: search } }, { summary: { contains: search } }],
          }
        : {}),
    },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      type: true,
      summary: true,
      createdAt: true,
      _count: {
        select: { experiences: true },
      },
    },
  });

  return companies.map(({ _count, ...company }) => ({
    ...company,
    experienceCount: _count.experiences,
  }));
}

export async function getPublishedCompanyBySlug(
  slug: string
): Promise<PublicCompanyDetail> {
  const company = await prisma.company.findFirst({
    where: { slug, published: true },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      type: true,
      summary: true,
      createdAt: true,
      experiences: {
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
        select: EXPERIENCE_SELECT,
      },
    },
  });

  if (!company) {
    throw new AppError('Company not found', 404);
  }

  return company;
}

export async function getAllCompaniesAdmin(): Promise<AdminCompanyRecord[]> {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      type: true,
      summary: true,
      published: true,
      createdAt: true,
      _count: {
        select: { experiences: true },
      },
    },
  });

  return companies.map(({ _count, ...company }) => ({
    ...company,
    experienceCount: _count.experiences,
  }));
}

export async function getCompanyByIdAdmin(id: number): Promise<AdminCompanyDetail> {
  const company = await prisma.company.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      type: true,
      summary: true,
      published: true,
      createdAt: true,
      experiences: {
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
        select: EXPERIENCE_SELECT,
      },
    },
  });

  if (!company) {
    throw new AppError('Company not found', 404);
  }

  return {
    ...company,
    experienceCount: company.experiences.length,
  };
}

export async function createCompany(
  input: CreateCompanyInput
): Promise<AdminCompanyRecord> {
  try {
    const created = await prisma.company.create({
      data: {
        slug: input.slug,
        name: input.name,
        logoUrl: input.logoUrl ?? null,
        type: input.type,
        summary: input.summary,
        published: input.published,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        logoUrl: true,
        type: true,
        summary: true,
        published: true,
        createdAt: true,
      },
    });

    return {
      ...created,
      experienceCount: 0,
    };
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A company with this slug already exists', 409);
    }
    throw error;
  }
}

export async function updateCompany(
  id: number,
  input: UpdateCompanyInput
): Promise<AdminCompanyRecord> {
  try {
    const updated = await prisma.company.update({
      where: { id },
      data: input,
      select: {
        id: true,
        slug: true,
        name: true,
        logoUrl: true,
        type: true,
        summary: true,
        published: true,
        createdAt: true,
        _count: {
          select: { experiences: true },
        },
      },
    });

    const { _count, ...company } = updated;
    return {
      ...company,
      experienceCount: _count.experiences,
    };
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A company with this slug already exists', 409);
    }
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('Company not found', 404);
    }
    throw error;
  }
}

export async function deleteCompany(id: number): Promise<void> {
  try {
    await prisma.company.delete({
      where: { id },
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('Company not found', 404);
    }
    throw error;
  }
}

export async function createCompanyExperience(
  companyId: number,
  input: CreateExperienceInput
): Promise<CompanyExperienceRecord> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });

  if (!company) {
    throw new AppError('Company not found', 404);
  }

  return prisma.companyExperience.create({
    data: {
      companyId,
      title: input.title,
      roundsInfo: input.roundsInfo,
      questions: input.questions ?? null,
      tips: input.tips ?? null,
      difficulty: input.difficulty,
      year: input.year ?? null,
    },
    select: EXPERIENCE_SELECT,
  });
}

export async function updateCompanyExperience(
  companyId: number,
  experienceId: number,
  input: UpdateExperienceInput
): Promise<CompanyExperienceRecord> {
  const existing = await prisma.companyExperience.findFirst({
    where: { id: experienceId, companyId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Company experience not found', 404);
  }

  return prisma.companyExperience.update({
    where: { id: experienceId },
    data: input,
    select: EXPERIENCE_SELECT,
  });
}

export async function deleteCompanyExperience(
  companyId: number,
  experienceId: number
): Promise<void> {
  const existing = await prisma.companyExperience.findFirst({
    where: { id: experienceId, companyId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Company experience not found', 404);
  }

  await prisma.companyExperience.delete({
    where: { id: experienceId },
  });
}

import type { NextFunction, Request, Response } from 'express';
import {
  createCompany,
  createCompanyExperience,
  deleteCompany,
  deleteCompanyExperience,
  getAllCompaniesAdmin,
  getCompanyByIdAdmin,
  getPublishedCompanies,
  getPublishedCompanyBySlug,
  updateCompany,
  updateCompanyExperience,
} from '../services/company.service';
import {
  companyIdParamSchema,
  companySlugParamSchema,
  createCompanySchema,
  createExperienceSchema,
  experienceParamsSchema,
  listCompaniesQuerySchema,
  updateCompanySchema,
  updateExperienceSchema,
} from '../validators/company.validator';

export async function listCompanies(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listCompaniesQuerySchema.parse(req.query);
    const companies = await getPublishedCompanies(query);
    res.status(200).json({ companies });
  } catch (error) {
    next(error);
  }
}

export async function getCompanyBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { slug } = companySlugParamSchema.parse(req.params);
    const company = await getPublishedCompanyBySlug(slug);
    res.status(200).json({ company });
  } catch (error) {
    next(error);
  }
}

export async function listCompaniesAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const companies = await getAllCompaniesAdmin();
    res.status(200).json({ companies });
  } catch (error) {
    next(error);
  }
}

export async function getCompanyAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = companyIdParamSchema.parse(req.params);
    const company = await getCompanyByIdAdmin(id);
    res.status(200).json({ company });
  } catch (error) {
    next(error);
  }
}

export async function createCompanyAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createCompanySchema.parse(req.body);
    const company = await createCompany(input);
    res.status(201).json({ company });
  } catch (error) {
    next(error);
  }
}

export async function updateCompanyAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = companyIdParamSchema.parse(req.params);
    const input = updateCompanySchema.parse(req.body);
    const company = await updateCompany(id, input);
    res.status(200).json({ company });
  } catch (error) {
    next(error);
  }
}

export async function deleteCompanyAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = companyIdParamSchema.parse(req.params);
    await deleteCompany(id);
    res.status(200).json({ message: 'Company deleted' });
  } catch (error) {
    next(error);
  }
}

export async function createCompanyExperienceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = companyIdParamSchema.parse(req.params);
    const input = createExperienceSchema.parse(req.body);
    const experience = await createCompanyExperience(id, input);
    res.status(201).json({ experience });
  } catch (error) {
    next(error);
  }
}

export async function updateCompanyExperienceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id, experienceId } = experienceParamsSchema.parse(req.params);
    const input = updateExperienceSchema.parse(req.body);
    const experience = await updateCompanyExperience(id, experienceId, input);
    res.status(200).json({ experience });
  } catch (error) {
    next(error);
  }
}

export async function deleteCompanyExperienceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id, experienceId } = experienceParamsSchema.parse(req.params);
    await deleteCompanyExperience(id, experienceId);
    res.status(200).json({ message: 'Company experience deleted' });
  } catch (error) {
    next(error);
  }
}

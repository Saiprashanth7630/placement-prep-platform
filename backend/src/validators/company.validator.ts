import { CompanyType } from '@prisma/client';
import { z } from 'zod';

const slugRegex = /^[a-z0-9-]+$/;

const optionalHttpUrlSchema = z
  .preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z
      .string()
      .trim()
      .max(500, 'Logo URL is too long')
      .url('Logo URL must be a valid URL')
      .refine(
        (url) => url.startsWith('https://') || url.startsWith('http://'),
        'Logo URL must start with http:// or https://'
      )
      .nullable()
  )
  .optional();

const optionalTextSchema = (maxLength?: number) =>
  z
    .preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      maxLength
        ? z.string().trim().max(maxLength, `Must be at most ${maxLength} characters`).nullable()
        : z.string().trim().nullable()
    )
    .optional();

const optionalYearSchema = z
  .preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : val),
    z.coerce
      .number()
      .int('Year must be a whole number')
      .min(2000, 'Year must be 2000 or later')
      .max(2100, 'Year must be 2100 or earlier')
      .nullable()
  )
  .optional();

export const listCompaniesQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search query is too long').optional(),
  type: z.nativeEnum(CompanyType).optional(),
});

export const companySlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Company slug is required')
    .max(80, 'Company slug is too long')
    .regex(slugRegex, 'Company slug must contain only lowercase letters, numbers, and hyphens'),
});

export const companyIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid company ID'),
});

export const experienceParamsSchema = z.object({
  id: z.coerce.number().int().positive('Invalid company ID'),
  experienceId: z.coerce.number().int().positive('Invalid experience ID'),
});

export const createCompanySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(80, 'Slug is too long')
    .regex(slugRegex, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  logoUrl: optionalHttpUrlSchema,
  type: z.nativeEnum(CompanyType).default(CompanyType.OTHER),
  summary: z.string().trim().min(1, 'Summary is required').max(2000, 'Summary is too long'),
  published: z.boolean().default(true),
});

export const updateCompanySchema = createCompanySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const createExperienceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160, 'Title is too long'),
  roundsInfo: z.string().trim().min(1, 'Rounds & pattern info is required'),
  questions: optionalTextSchema(),
  tips: optionalTextSchema(4000),
  difficulty: z.coerce
    .number()
    .int('Difficulty must be a whole number')
    .min(1, 'Difficulty must be between 1 and 5')
    .max(5, 'Difficulty must be between 1 and 5')
    .default(3),
  year: optionalYearSchema,
});

export const updateExperienceSchema = createExperienceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type CreateExperienceInput = z.infer<typeof createExperienceSchema>;
export type UpdateExperienceInput = z.infer<typeof updateExperienceSchema>;

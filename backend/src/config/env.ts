import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z
    .string()
    .min(1, 'PORT is required')
    .transform((val) => Number(val))
    .pipe(z.number().int().positive('PORT must be a positive integer')),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().min(1, 'JWT_EXPIRES_IN is required'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  FRONTEND_URL: z.string().url('FRONTEND_URL must be a valid URL'),
  ENABLE_CRON: z
    .string()
    .optional()
    .default('false')
    .transform((val) => val.trim().toLowerCase() === 'true'),
  INGEST_INTERVAL_HOURS: z
    .string()
    .optional()
    .transform((val) => {
      const trimmed = val?.trim();
      return trimmed ? Number(trimmed) : 6;
    })
    .pipe(
      z
        .number()
        .int('INGEST_INTERVAL_HOURS must be an integer')
        .min(1, 'INGEST_INTERVAL_HOURS must be at least 1')
        .max(24, 'INGEST_INTERVAL_HOURS must be at most 24')
    ),
  INGEST_SECRET: z
    .string()
    .optional()
    .default('')
    .transform((val) => val.trim()),
  // Optional so the API can start without it; uploads and downloads then return 503
  BLOB_READ_WRITE_TOKEN: z
    .string()
    .optional()
    .default('')
    .transform((val) => val.trim()),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid or missing environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

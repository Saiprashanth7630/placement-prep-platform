import { z } from 'zod';

const YOUTUBE_HOSTNAMES = new Set(['youtube.com', 'www.youtube.com', 'youtu.be']);
const INSTAGRAM_HOSTNAMES = new Set(['instagram.com', 'www.instagram.com']);
const UPLOADED_PHOTO_PATH_REGEX = /^\/api\/site-settings\/photo\/[a-z0-9-_]+\.(jpg|jpeg|png|webp)$/;

function parseOptionalHttpsDomainUrl(
  allowedHostnames: Set<string>,
  label: string
) {
  return z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z
      .string()
      .trim()
      .max(500, `${label} is too long`)
      .superRefine((value, ctx) => {
        let parsed: URL;
        try {
          parsed = new URL(value);
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${label} must be a valid https:// URL`,
          });
          return;
        }

        if (parsed.protocol !== 'https:') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${label} must use https://`,
          });
          return;
        }

        if (!allowedHostnames.has(parsed.hostname.toLowerCase())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${label} must be on ${Array.from(allowedHostnames).join(' or ')}`,
          });
        }
      })
      .nullable()
  );
}

const optionalPhotoUrlSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
  z
    .string()
    .trim()
    .max(500, 'Photo URL is too long')
    .superRefine((value, ctx) => {
      if (UPLOADED_PHOTO_PATH_REGEX.test(value)) {
        return;
      }

      if (value === '/images/creator-avatar.svg') {
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(value);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Photo URL must be a valid https:// URL or uploaded photo path',
        });
        return;
      }

      if (parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Photo URL must use https://',
        });
      }
    })
    .nullable()
);

export const photoFilenameParamSchema = z.object({
  filename: z
    .string()
    .trim()
    .regex(/^[a-z0-9-_]+\.(jpg|jpeg|png|webp)$/, 'Invalid photo filename'),
});

export const updateSiteSettingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required')
    .max(80, 'Display name must be at most 80 characters'),
  tagline: z
    .string()
    .trim()
    .min(1, 'Tagline is required')
    .max(160, 'Tagline must be at most 160 characters'),
  bio: z
    .string()
    .trim()
    .min(1, 'Bio is required')
    .max(1500, 'Bio must be at most 1500 characters'),
  photoUrl: optionalPhotoUrlSchema.optional().default(null),
  youtubeUrl: parseOptionalHttpsDomainUrl(YOUTUBE_HOSTNAMES, 'YouTube URL')
    .optional()
    .default(null),
  instagramUrl: parseOptionalHttpsDomainUrl(INSTAGRAM_HOSTNAMES, 'Instagram URL')
    .optional()
    .default(null),
});

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;

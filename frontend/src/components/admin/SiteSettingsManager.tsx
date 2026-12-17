'use client';

import {
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Save,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_PROFILE_PHOTO_URL,
  resolveSitePhotoUrl,
} from '@/config/site';
import { ApiError, apiFetch } from '@/lib/api';
import { useSiteSettings } from '@/providers/SiteSettingsProvider';
import type { SiteSettings } from '@/types/content';

interface SiteSettingsFormState {
  displayName: string;
  tagline: string;
  bio: string;
  photoUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
}

type FieldErrors = Partial<Record<keyof SiteSettingsFormState, string>>;

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

const MAX_DISPLAY_NAME = 80;
const MAX_TAGLINE = 160;
const MAX_BIO = 1500;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const UPLOADED_PHOTO_PATH_REGEX = /^\/api\/site-settings\/photo\/[a-z0-9-_]+\.(jpg|jpeg|png|webp)$/;

const YOUTUBE_HOSTNAMES = new Set(['youtube.com', 'www.youtube.com', 'youtu.be']);
const INSTAGRAM_HOSTNAMES = new Set(['instagram.com', 'www.instagram.com']);

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500';

const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300';

function validateHttpsDomainUrl(
  rawValue: string,
  allowedHostnames: Set<string>,
  label: string
): string | undefined {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return undefined;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return `${label} must be a valid https:// URL.`;
  }

  if (parsed.protocol !== 'https:') {
    return `${label} must use https:// (other schemes like javascript: are not allowed).`;
  }

  if (!allowedHostnames.has(parsed.hostname.toLowerCase())) {
    return `${label} must use ${Array.from(allowedHostnames).join(' or ')}.`;
  }

  return undefined;
}

function validatePhotoUrl(rawValue: string): string | undefined {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return undefined;
  }

  if (UPLOADED_PHOTO_PATH_REGEX.test(trimmed) || trimmed === DEFAULT_PROFILE_PHOTO_URL) {
    return undefined;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Photo URL must be a valid https:// URL or an uploaded photo path.';
  }

  if (parsed.protocol !== 'https:') {
    return 'Photo URL must use https://.';
  }

  return undefined;
}

function validateForm(form: SiteSettingsFormState): FieldErrors {
  const errors: FieldErrors = {};

  const displayName = form.displayName.trim();
  if (!displayName) {
    errors.displayName = 'Display name is required.';
  } else if (displayName.length > MAX_DISPLAY_NAME) {
    errors.displayName = `Display name must be at most ${MAX_DISPLAY_NAME} characters.`;
  }

  const tagline = form.tagline.trim();
  if (!tagline) {
    errors.tagline = 'Tagline is required.';
  } else if (tagline.length > MAX_TAGLINE) {
    errors.tagline = `Tagline must be at most ${MAX_TAGLINE} characters.`;
  }

  const bio = form.bio.trim();
  if (!bio) {
    errors.bio = 'Bio is required.';
  } else if (bio.length > MAX_BIO) {
    errors.bio = `Bio must be at most ${MAX_BIO} characters.`;
  }

  const photoErr = validatePhotoUrl(form.photoUrl);
  if (photoErr) {
    errors.photoUrl = photoErr;
  }

  const ytErr = validateHttpsDomainUrl(form.youtubeUrl, YOUTUBE_HOSTNAMES, 'YouTube URL');
  if (ytErr) {
    errors.youtubeUrl = ytErr;
  }

  const igErr = validateHttpsDomainUrl(
    form.instagramUrl,
    INSTAGRAM_HOSTNAMES,
    'Instagram URL'
  );
  if (igErr) {
    errors.instagramUrl = igErr;
  }

  return errors;
}

function toFormState(settings: SiteSettings): SiteSettingsFormState {
  return {
    displayName: settings.displayName,
    tagline: settings.tagline,
    bio: settings.bio,
    photoUrl: settings.photoUrl ?? '',
    youtubeUrl: settings.youtubeUrl ?? '',
    instagramUrl: settings.instagramUrl ?? '',
  };
}

export function SiteSettingsManager() {
  const { setSettings: setGlobalSettings } = useSiteSettings();
  const [form, setForm] = useState<SiteSettingsFormState | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function loadCurrentSettings() {
      try {
        const data = await apiFetch<{ settings: SiteSettings }>('/site-settings');
        if (active) {
          setForm(toFormState(data.settings));
          setGlobalSettings(data.settings);
        }
      } catch (err) {
        if (active) {
          setToast({
            type: 'error',
            message: err instanceof ApiError ? err.message : 'Failed to load site settings.',
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCurrentSettings();
    return () => {
      active = false;
    };
  }, [setGlobalSettings]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateField = <K extends keyof SiteSettingsFormState>(
    key: K,
    value: SiteSettingsFormState[K]
  ) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setFieldErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (key === 'photoUrl') {
      setPreviewError(false);
    }
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setFieldErrors((prev) => ({
        ...prev,
        photoUrl: 'Only JPG, PNG, and WebP images are allowed.',
      }));
      event.target.value = '';
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        photoUrl: 'Image size must be 2 MB or smaller.',
      }));
      event.target.value = '';
      return;
    }

    setUploadingPhoto(true);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.photoUrl;
      return next;
    });

    try {
      const formData = new FormData();
      formData.append('photo', file);

      const data = await apiFetch<{ photoUrl: string }>('/admin/site-settings/photo', {
        method: 'POST',
        body: formData,
      });

      setForm((prev) => (prev ? { ...prev, photoUrl: data.photoUrl } : prev));
      setPreviewError(false);
      setToast({
        type: 'success',
        message: 'Photo uploaded! Click "Save Settings" to publish it on the home page.',
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to upload photo. Please try again.';
      setFieldErrors((prev) => ({ ...prev, photoUrl: message }));
      setToast({ type: 'error', message });
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) {
      return;
    }

    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setToast({
        type: 'error',
        message: 'Please fix the highlighted validation errors before saving.',
      });
      return;
    }

    setSaving(true);
    setFieldErrors({});

    try {
      const payload = {
        displayName: form.displayName.trim(),
        tagline: form.tagline.trim(),
        bio: form.bio.trim(),
        photoUrl: form.photoUrl.trim(),
        youtubeUrl: form.youtubeUrl.trim(),
        instagramUrl: form.instagramUrl.trim(),
      };

      const data = await apiFetch<{ settings: SiteSettings }>('/admin/site-settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setForm(toFormState(data.settings));
      setGlobalSettings(data.settings);
      setPreviewError(false);
      setToast({
        type: 'success',
        message: 'Site settings saved and live on the home page.',
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Could not save site settings.';
      setToast({ type: 'error', message });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="h-9 w-60 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 h-96 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900" />
      </section>
    );
  }

  const previewUrl = previewError
    ? DEFAULT_PROFILE_PHOTO_URL
    : resolveSitePhotoUrl(form.photoUrl);

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Site Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Update your profile photo, display name, tagline, bio, and social links shown on the home page.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>View Home Page</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Profile Photo Upload + Live Preview + URL Fallback */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/40">
          <p className={labelClass}>Profile Photo</p>
          <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow ring-2 ring-indigo-500/20 dark:border-slate-900 dark:bg-slate-900">
              <Image
                src={previewUrl}
                alt="Profile photo preview"
                width={96}
                height={96}
                unoptimized
                onError={() => setPreviewError(true)}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  id="settings-photo-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo (JPG/PNG/WebP · max 2 MB)'}</span>
                </button>

                {form.photoUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('photoUrl', '')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Use default avatar</span>
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="settings-photo-url" className="block text-xs text-slate-500 dark:text-slate-400">
                  Or paste an https:// image URL
                </label>
                <input
                  id="settings-photo-url"
                  type="text"
                  value={form.photoUrl}
                  onChange={(e) => updateField('photoUrl', e.target.value)}
                  placeholder="https://... (leave empty for default avatar)"
                  className={`mt-1 ${inputClass}`}
                />
                {fieldErrors.photoUrl && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {fieldErrors.photoUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Display Name */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="settings-display-name" className={labelClass}>
              Display Name
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {form.displayName.length}/{MAX_DISPLAY_NAME}
            </span>
          </div>
          <input
            id="settings-display-name"
            type="text"
            maxLength={MAX_DISPLAY_NAME + 20}
            value={form.displayName}
            onChange={(e) => updateField('displayName', e.target.value)}
            placeholder="Your name"
            className={`mt-1 ${inputClass}`}
          />
          {fieldErrors.displayName && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.displayName}
            </p>
          )}
        </div>

        {/* Tagline */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="settings-tagline" className={labelClass}>
              Tagline
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {form.tagline.length}/{MAX_TAGLINE}
            </span>
          </div>
          <input
            id="settings-tagline"
            type="text"
            maxLength={MAX_TAGLINE + 20}
            value={form.tagline}
            onChange={(e) => updateField('tagline', e.target.value)}
            placeholder="One-line hook shown in the hero"
            className={`mt-1 ${inputClass}`}
          />
          {fieldErrors.tagline && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.tagline}
            </p>
          )}
        </div>

        {/* Bio */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="settings-bio" className={labelClass}>
              Bio (plain text)
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {form.bio.length}/{MAX_BIO}
            </span>
          </div>
          <textarea
            id="settings-bio"
            rows={4}
            maxLength={MAX_BIO + 50}
            value={form.bio}
            onChange={(e) => updateField('bio', e.target.value)}
            placeholder="Tell visitors who you are and what they will find here..."
            className={`mt-1 ${inputClass}`}
          />
          {fieldErrors.bio && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.bio}
            </p>
          )}
        </div>

        {/* Social Links */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-youtube" className={labelClass}>
              YouTube URL (optional)
            </label>
            <input
              id="settings-youtube"
              type="url"
              value={form.youtubeUrl}
              onChange={(e) => updateField('youtubeUrl', e.target.value)}
              placeholder="https://www.youtube.com/@yourchannel"
              className={`mt-1 ${inputClass}`}
            />
            {fieldErrors.youtubeUrl && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {fieldErrors.youtubeUrl}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="settings-instagram" className={labelClass}>
              Instagram URL (optional)
            </label>
            <input
              id="settings-instagram"
              type="url"
              value={form.instagramUrl}
              onChange={(e) => updateField('instagramUrl', e.target.value)}
              placeholder="https://www.instagram.com/yourhandle"
              className={`mt-1 ${inputClass}`}
            />
            {fieldErrors.instagramUrl && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {fieldErrors.instagramUrl}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950 dark:text-emerald-200'
              : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/70 dark:bg-red-950 dark:text-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
          )}
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-current opacity-60 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}

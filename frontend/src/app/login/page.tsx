'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';

function getSafeRedirectPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith('/') || nextParam.startsWith('//')) {
    return '/';
  }
  return nextParam;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, loginWithGoogle } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const redirectPath = getSafeRedirectPath(searchParams.get('next'));

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(redirectPath);
    }
  }, [isLoading, user, router, redirectPath]);

  const handleGoogleCredential = async (idToken: string) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(idToken);
      router.replace(redirectPath);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Sign-in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
            PP
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in to PlacementPrep
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Use your Google account to unlock downloadable study sheets, checklists, and
            placement resources.
          </p>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="mx-auto h-10 w-[280px] animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : user ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              Signed in as <span className="font-semibold">{user.name}</span>. Redirecting...
            </div>
          ) : (
            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={(msg) => setErrorMessage(msg)}
              disabled={submitting}
            />
          )}
        </div>

        {submitting && (
          <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
            Verifying your Google account...
          </p>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Public round guides, company experiences, and AI news remain open without signing
          in.{' '}
          <Link href="/" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Back to home
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md items-center px-4 py-12">
          <div className="h-72 w-full animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />
        </section>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

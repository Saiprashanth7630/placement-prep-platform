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
      <div className="w-full rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
            PP
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-text">
            Sign in to PlacementPrep
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Use your Google account to unlock downloadable study sheets, checklists, and
            placement resources.
          </p>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="mx-auto h-10 w-[280px] animate-pulse rounded-md bg-surface-alt" />
          ) : user ? (
            <div className="rounded-xl border border-success/40 bg-success/15 p-4 text-center text-sm text-success">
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
          <p className="mt-4 text-center text-sm text-text-muted">
            Verifying your Google account...
          </p>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-accent/50 bg-accent/15 p-3 text-center text-sm text-accent"
          >
            {errorMessage}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-text-muted">
          Public round guides, company experiences, and AI news remain open without signing
          in.{' '}
          <Link href="/" className="font-medium text-theme-accent-strong hover:underline">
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
          <div className="h-72 w-full animate-pulse rounded-2xl border border-border bg-surface-alt" />
        </section>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

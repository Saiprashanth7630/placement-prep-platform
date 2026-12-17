'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/providers/ThemeProvider';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      width?: number;
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void | Promise<void>;
  onError?: (message: string) => void;
  disabled?: boolean;
}

const GIS_SCRIPT_ID = 'google-identity-services';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

export function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
}: GoogleSignInButtonProps) {
  const { theme } = useTheme();
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [scriptLoaded, setScriptLoaded] = useState<boolean>(false);

  onCredentialRef.current = onCredential;
  onErrorRef.current = onError;

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

  useEffect(() => {
    if (!clientId) {
      return;
    }

    if (window.google?.accounts?.id) {
      setScriptLoaded(true);
      return;
    }

    let script = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;
    const handleLoad = () => setScriptLoaded(true);
    const handleError = () => {
      onErrorRef.current?.('Failed to load Google Sign-In script.');
    };

    if (!script) {
      script = document.createElement('script');
      script.id = GIS_SCRIPT_ID;
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    return () => {
      script?.removeEventListener('load', handleLoad);
      script?.removeEventListener('error', handleError);
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !scriptLoaded || !buttonContainerRef.current) {
      return;
    }

    const googleId = window.google?.accounts?.id;
    if (!googleId) {
      return;
    }

    buttonContainerRef.current.innerHTML = '';

    googleId.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response.credential) {
          void onCredentialRef.current(response.credential);
        } else {
          onErrorRef.current?.('Google sign-in did not return a credential.');
        }
      },
    });

    googleId.renderButton(buttonContainerRef.current, {
      theme: theme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      shape: 'rectangular',
      text: 'continue_with',
      width: 280,
    });
  }, [clientId, scriptLoaded, theme]);

  if (!clientId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
        Google Sign-In is not configured yet. Set{' '}
        <code className="font-mono text-xs">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in{' '}
        <code className="font-mono text-xs">frontend/.env.local</code>.
      </div>
    );
  }

  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
      {!scriptLoaded && (
        <div className="mx-auto h-10 w-[280px] animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
      )}
      <div
        ref={buttonContainerRef}
        className="flex min-h-[44px] items-center justify-center"
      />
    </div>
  );
}

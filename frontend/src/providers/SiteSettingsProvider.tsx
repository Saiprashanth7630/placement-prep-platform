'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { DEFAULT_SITE_SETTINGS } from '@/config/site';
import { apiFetch } from '@/lib/api';
import type { SiteSettings } from '@/types/content';

interface SiteSettingsContextValue {
  settings: SiteSettings;
  isLoading: boolean;
  setSettings: (next: SiteSettings) => void;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(
  undefined
);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch<{ settings: SiteSettings }>('/site-settings');
      setSettings(data.settings);
    } catch {
      // Fall back gracefully to DEFAULT_SITE_SETTINGS
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        isLoading,
        setSettings,
        refreshSettings,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error('useSiteSettings must be used within a SiteSettingsProvider');
  }
  return context;
}

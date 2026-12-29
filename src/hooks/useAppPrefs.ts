import { useCallback, useEffect, useState } from 'react';
import { LanguageCode, ThemeMode } from '../types';
import { STORAGE_PREFIX } from '../config/constants';
import { readStorage, writeStorage } from '../repositories/localStorageClient';

const THEME_KEY = `${STORAGE_PREFIX}theme`;
const LANGUAGE_KEY = `${STORAGE_PREFIX}language`;
const ONBOARDING_KEY = `${STORAGE_PREFIX}onboarding_done`;
const VOICE_REPLY_KEY = `${STORAGE_PREFIX}voice_reply`;

export function useAppPrefs() {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const raw = window.localStorage.getItem(THEME_KEY);
      return raw === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [language, setLanguageState] = useState<LanguageCode>(() =>
    readStorage<LanguageCode>(LANGUAGE_KEY, 'en'),
  );

  const [onboardingDone, setOnboardingDoneState] = useState<boolean>(() =>
    readStorage<boolean>(ONBOARDING_KEY, false),
  );

  const [voiceReplyEnabled, setVoiceReplyEnabledState] = useState<boolean>(() =>
    readStorage<boolean>(VOICE_REPLY_KEY, false),
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    writeStorage(LANGUAGE_KEY, next);
  }, []);

  const toggleVoiceReply = useCallback(() => {
    setVoiceReplyEnabledState((prev) => {
      const next = !prev;
      writeStorage(VOICE_REPLY_KEY, next);
      return next;
    });
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboardingDoneState(true);
    writeStorage(ONBOARDING_KEY, true);
  }, []);

  const resetOnboarding = useCallback(() => {
    setOnboardingDoneState(false);
    writeStorage(ONBOARDING_KEY, false);
  }, []);

  return {
    theme,
    setTheme,
    toggleTheme,
    language,
    setLanguage,
    voiceReplyEnabled,
    toggleVoiceReply,
    onboardingDone,
    completeOnboarding,
    resetOnboarding,
  };
}

"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AccentPreference, LanguagePreference, ThemePreference } from "@/lib/janvera";
import { getDictionary } from "@/lib/i18n";

export type PreferencesValue = {
  theme: ThemePreference;
  accent: AccentPreference;
  language: LanguagePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (value: ThemePreference) => void;
  setAccent: (value: AccentPreference) => void;
  setLanguage: (value: LanguagePreference) => void;
  dict: ReturnType<typeof getDictionary>;
};

const PreferencesContext = createContext<PreferencesValue | null>(null);

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function writeLocalPref(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // abaikan
  }
}

export function PreferencesProvider({
  initialTheme,
  initialAccent,
  initialLanguage,
  userId,
  children,
}: {
  initialTheme: ThemePreference;
  initialAccent: AccentPreference;
  initialLanguage: LanguagePreference;
  userId: string;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemePreference>(initialTheme);
  const [accent, setAccentState] = useState<AccentPreference>(initialAccent);
  const [language, setLanguageState] = useState<LanguagePreference>(initialLanguage);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");

  const resolvedTheme: "light" | "dark" =
    theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    const nextResolved = theme === "system" ? (mq.matches ? "dark" : "light") : theme;
    document.documentElement.dataset.theme = nextResolved;
    document.documentElement.dataset.themeMode = theme;
    writeLocalPref(`janvera_theme_${userId}`, theme);

    if (theme === "system") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
  }, [theme, userId]);

  useEffect(() => {
    if (theme !== "system") return;
    const resolved = resolveSystemTheme();
    document.documentElement.dataset.theme = resolved;
  }, [theme, systemTheme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    writeLocalPref(`janvera_accent_${userId}`, accent);
  }, [accent, userId]);

  useEffect(() => {
    document.documentElement.lang = language;
    writeLocalPref(`janvera_lang_${userId}`, language);
  }, [language, userId]);

  const value = useMemo<PreferencesValue>(
    () => ({
      theme,
      accent,
      language,
      resolvedTheme,
      setTheme: setThemeState,
      setAccent: setAccentState,
      setLanguage: setLanguageState,
      dict: getDictionary(language),
    }),
    [theme, accent, language, resolvedTheme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    return {
      theme: "light",
      accent: "burgundy",
      language: "id",
      resolvedTheme: "light",
      setTheme: () => {},
      setAccent: () => {},
      setLanguage: () => {},
      dict: getDictionary("id"),
    };
  }
  return ctx;
}

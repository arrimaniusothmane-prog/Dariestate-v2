"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

const STORAGE_KEY = "darestate.locale";
const SUPPORTED_LOCALES: Locale[] = ["fr", "ar", "en"];
const DEFAULT_LOCALE: Locale = "fr";

function isLocale(value: string | null): value is Locale {
  return value !== null && SUPPORTED_LOCALES.includes(value as Locale);
}

function dirForLocale(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

function applyLocaleToDocument(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = dirForLocale(locale);
}

// Locale lives in an external store so it can be restored after hydration
// without a setState-in-effect cascade (and without SSR mismatches).
let currentLocale: Locale = DEFAULT_LOCALE;
let hasReadStorage = false;
const listeners = new Set<() => void>();

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function getSnapshot(): Locale {
  if (!hasReadStorage) {
    currentLocale = readStoredLocale();
    hasReadStorage = true;
  }
  return currentLocale;
}

function getServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    currentLocale = readStoredLocale();
    onChange();
  };

  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function persistLocale(locale: Locale) {
  currentLocale = locale;
  hasReadStorage = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable (private mode); switching still works in-session.
  }
  listeners.forEach((listener) => listener());
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolveTranslation(locale: Locale, key: string): string | undefined {
  const result = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, translations[locale] as unknown);

  return typeof result === "string" ? result : undefined;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    applyLocaleToDocument(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    persistLocale(next);
  }, []);

  const t = useCallback(
    (key: string) => {
      return (
        resolveTranslation(locale, key) ??
        resolveTranslation(DEFAULT_LOCALE, key) ??
        key
      );
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

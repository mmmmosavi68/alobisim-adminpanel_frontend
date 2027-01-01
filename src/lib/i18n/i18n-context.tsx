import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { faMessages } from "./fa";
import { enMessages } from "./en";
import { arMessages } from "./ar";

export type Locale = "fa" | "en" | "ar";
export type Direction = "rtl" | "ltr";

const LOCALE_STORAGE_KEY = "alobisim-locale";

const dictionaries: Record<Locale, Record<string, unknown>> = {
  fa: faMessages as unknown as Record<string, unknown>,
  en: enMessages as unknown as Record<string, unknown>,
  ar: arMessages as unknown as Record<string, unknown>,
};

function readInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "en" || saved === "fa" || saved === "ar") return saved;
  } catch {
    // ignore
  }
  return "fa";
}

function getNestedValue(obj: Record<string, unknown>, key: string): string | undefined {
  const parts = key.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (!current || typeof current !== "object" || !(part in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

export type TranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

interface I18nContextValue {
  locale: Locale;
  dir: Direction;
  setLocale: (locale: Locale) => void;
  t: TranslateFn;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);
  const dir: Direction = locale === "en" ? "ltr" : "rtl";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale, dir]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const t = useCallback<TranslateFn>(
    (key, params) => {
      const template =
        getNestedValue(dictionaries[locale], key) ??
        getNestedValue(dictionaries.fa, key) ??
        key;

      if (!params) return template;

      return template.replace(/\{(\w+)\}/g, (_, token: string) => {
        const val = params[token];
        return val === undefined ? `{${token}}` : String(val);
      });
    },
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-SA" : "en-US", options).format(value),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir, setLocale, t, formatNumber }),
    [locale, dir, setLocale, t, formatNumber],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

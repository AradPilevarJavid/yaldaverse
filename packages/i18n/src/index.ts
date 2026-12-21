import type { Locale } from "@yaldaverse/shared";
import { en, type Dictionary } from "./en";
import { fa } from "./fa";

export type { Dictionary };

export const LOCALES: readonly Locale[] = ["fa", "en"];
export const DEFAULT_LOCALE: Locale = "fa";

export const dictionaries: Record<Locale, Dictionary> = { fa, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: unknown): value is Locale {
  return value === "fa" || value === "en";
}

export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

/** Format a number using the locale's digits. */
export function formatNumber(value: number, locale: Locale): string {
  try {
    return new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(value);
  } catch {
    return String(value);
  }
}

export { en, fa };

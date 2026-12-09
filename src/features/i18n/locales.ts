import { COUNTRY_PROFILES, countryProfile } from '@/data/countryRegistry';
import type { Locale } from '@/types/content';
import type { CountryCode } from '@/types/country';

export interface UiLocale { code: string; nameNative: string; nameEnglish: string; flagEmoji: string }
const all = [...COUNTRY_PROFILES.PL.locales, ...COUNTRY_PROFILES.IT.locales];
export const UI_LOCALES: UiLocale[] = [...new Map(all.map((l) => [l.code, l])).values()];
export const FALLBACK_UI_LOCALE = 'en';
export const findUiLocale = (code: string | null | undefined) => UI_LOCALES.find((l) => l.code === code) ?? null;
export function deviceUiLocale(): string {
  try {
    const code = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/)[0].toLowerCase();
    return findUiLocale(code) ? code : FALLBACK_UI_LOCALE;
  } catch { return FALLBACK_UI_LOCALE; }
}
const BCP47: Record<string, string> = { pl: 'pl-PL', it: 'it-IT', en: 'en-GB', uk: 'uk-UA', ru: 'ru-RU',
  de: 'de-DE', fr: 'fr-FR', es: 'es-ES', tr: 'tr-TR', ro: 'ro-RO', ar: 'ar-EG' };
export const bcp47For = (code: string): string => BCP47[code] ?? 'en-GB';
export const dateLocaleFor = bcp47For;
export function isExamLanguage(code: string | null | undefined, country: CountryCode = 'PL'): boolean {
  return !!code && countryProfile(country).examLanguages.includes(code);
}
export const allLocales = (country: CountryCode = 'PL'): Locale[] => countryProfile(country).locales;
export const findLocale = (code: string | null | undefined, country: CountryCode = 'PL'): Locale | null =>
  allLocales(country).find((locale) => locale.code === code) ?? null;
export const examLocales = (country: CountryCode = 'PL'): Locale[] => countryProfile(country).examLanguages
  .map((code) => findLocale(code, country)).filter((locale): locale is Locale => locale !== null);
export const studyLocales = (country: CountryCode = 'PL'): Locale[] => allLocales(country).filter((l) => !isExamLanguage(l.code, country));

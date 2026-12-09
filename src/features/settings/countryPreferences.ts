import { countryProfile } from '@/data/countryRegistry';
import { countryCodeOrDefault, isCountryCode, type CountryCode } from '@/types/country';

export interface CountryPreferences {
  questionLocale: string;
  localeCode: string | null;
  licenceCategory: string;
  licenceChosen: boolean;
  studySetupComplete: boolean;
  examDate: string | null;
}
export interface CountrySettings extends CountryPreferences {
  countryCode: CountryCode;
  countryChosen: boolean;
  countryPreferences: Partial<Record<CountryCode, CountryPreferences>>;
}
export function defaultCountryPreferences(code: CountryCode): CountryPreferences {
  return { questionLocale: countryProfile(code).originalLocale, localeCode: null,
    licenceCategory: 'B', licenceChosen: false, studySetupComplete: false, examDate: null };
}
export function normalizeCountryPreferences(code: CountryCode, value: Partial<CountryPreferences>): CountryPreferences {
  const profile = countryProfile(code);
  const defaults = defaultCountryPreferences(code);
  const questionLocale = profile.examLanguages.includes(value.questionLocale ?? '') ? value.questionLocale! : defaults.questionLocale;
  const localeCode = profile.locales.some((l) => l.code === value.localeCode)
    && !profile.examLanguages.includes(value.localeCode ?? '') ? value.localeCode! : null;
  const licenceCategory = profile.licences.some((l) => l.code === value.licenceCategory) ? value.licenceCategory! : 'B';
  return { questionLocale, localeCode, licenceCategory, licenceChosen: value.licenceChosen === true, studySetupComplete: value.studySetupComplete === true,
    examDate: typeof value.examDate === 'string' ? value.examDate : null };
}
export function migrateCountrySettings<T extends CountrySettings>(stored: Partial<T> | null, defaults: T): T {
  if (!stored || typeof stored !== 'object') return defaults;
  const code = countryCodeOrDefault(stored.countryCode);
  const values = { ...stored, studySetupComplete: stored.studySetupComplete
    ?? ('onboarded' in stored && stored.onboarded === true) };
  if (values.questionLocale === undefined && countryProfile(code).examLanguages.includes(values.localeCode ?? '')) {
    values.questionLocale = values.localeCode!; values.localeCode = null;
  }
  const current = normalizeCountryPreferences(code, { ...defaultCountryPreferences(code), ...values });
  return { ...defaults, ...stored, ...current, countryCode: code,
    countryChosen: stored.countryChosen ?? isCountryCode(stored.countryCode),
    countryPreferences: { ...(stored.countryPreferences ?? {}), [code]: current } };
}
export function applyCountrySettingsPatch<T extends CountrySettings>(state: T, patch: Partial<T>): T {
  const code = patch.countryCode && isCountryCode(patch.countryCode) ? patch.countryCode : state.countryCode;
  const profiles = { ...state.countryPreferences, [state.countryCode]: normalizeCountryPreferences(state.countryCode, state) };
  const previous = code === state.countryCode ? state : profiles[code] ?? defaultCountryPreferences(code);
  const current = normalizeCountryPreferences(code, { ...previous, ...patch });
  return { ...state, ...patch, ...current, countryCode: code,
    countryChosen: code !== state.countryCode ? true : patch.countryChosen ?? state.countryChosen,
    countryPreferences: { ...profiles, [code]: current } };
}

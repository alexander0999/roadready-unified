export const COUNTRY_CODES = ['PL', 'IT'] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];
export function isCountryCode(value: unknown): value is CountryCode {
  return value === 'PL' || value === 'IT';
}
export function countryCodeOrDefault(value: unknown): CountryCode {
  return isCountryCode(value) ? value : 'PL';
}

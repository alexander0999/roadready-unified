import { countryProfile, type CountryLicence, type LicenceGroup } from '@/data/countryRegistry';
import type { CountryCode } from '@/types/country';
export type LicenceCategory = CountryLicence;
export type { LicenceGroup };
export const LICENCE_GROUPS: LicenceGroup[] = ['car', 'moto', 'truck', 'bus', 'other'];
export const DEFAULT_LICENCE = 'B';
export const licenceCategories = (country: CountryCode): CountryLicence[] => countryProfile(country).licences;
export const pickableLicences = (current: string, country: CountryCode = 'PL'): CountryLicence[] =>
  licenceCategories(country).filter((l) => !l.hidden || l.code === current);
export const findLicence = (code: string, country: CountryCode = 'PL'): CountryLicence =>
  licenceCategories(country).find((l) => l.code === code) ?? licenceCategories(country).find((l) => l.code === DEFAULT_LICENCE)!;

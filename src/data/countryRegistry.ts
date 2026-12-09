import type { IconName } from '@/components/ui/Icon';
import type { ContentBundle, Locale } from '@/types/content';
import type { CountryCode } from '@/types/country';
import { DEMO_BUNDLE as PL_BUNDLE, LOCALES as PL_LOCALES } from './countries/poland';
import { DEMO_BUNDLE as IT_BUNDLE, LOCALES as IT_LOCALES } from './countries/italy';

export type LicenceGroup = 'moto' | 'car' | 'truck' | 'bus' | 'other';
export interface CountryLicence {
  code: string; group: LicenceGroup; icon: IconName; minAge: number; hidden?: boolean;
}
export interface CountryProfile {
  code: CountryCode; seed: ContentBundle; contentUrl: string; originalLocale: string;
  examLanguages: readonly string[]; locales: Locale[]; licences: CountryLicence[];
}
const COMMON_LICENCES: CountryLicence[] = [
  { code: 'AM', group: 'moto', icon: 'bike', minAge: 14 },
  { code: 'A1', group: 'moto', icon: 'bike', minAge: 16 },
  { code: 'A2', group: 'moto', icon: 'bike', minAge: 18 },
  { code: 'A', group: 'moto', icon: 'bike', minAge: 24 },
  { code: 'B1', group: 'car', icon: 'car-front', minAge: 16, hidden: true },
  { code: 'B', group: 'car', icon: 'car-front', minAge: 18 },
];
export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
  PL: {
    code: 'PL', seed: PL_BUNDLE, contentUrl: 'https://roadready-pl.web.app/content.json',
    originalLocale: 'pl', examLanguages: ['pl', 'en', 'de', 'uk'],
    locales: [{ code: 'pl', nameNative: 'Polski', nameEnglish: 'Polish', direction: 'ltr', flagEmoji: '🇵🇱' }, ...PL_LOCALES],
    licences: [...COMMON_LICENCES,
      { code: 'C1', group: 'truck', icon: 'truck', minAge: 18, hidden: true },
      { code: 'C', group: 'truck', icon: 'truck', minAge: 21 },
      { code: 'D1', group: 'bus', icon: 'bus', minAge: 21, hidden: true },
      { code: 'D', group: 'bus', icon: 'bus', minAge: 24 },
      { code: 'T', group: 'other', icon: 'tractor', minAge: 16, hidden: true },
      { code: 'PT', group: 'other', icon: 'tram-front', minAge: 21, hidden: true },
    ],
  },
  IT: {
    code: 'IT', seed: IT_BUNDLE, contentUrl: 'https://roadready-it.web.app/content.json',
    originalLocale: 'it', examLanguages: ['it', 'de', 'fr'],
    locales: [{ code: 'it', nameNative: 'Italiano', nameEnglish: 'Italian', direction: 'ltr', flagEmoji: '🇮🇹' }, ...IT_LOCALES],
    licences: [...COMMON_LICENCES, { code: 'BE', group: 'car', icon: 'car-front', minAge: 18, hidden: true }],
  },
};
export const COUNTRIES = Object.values(COUNTRY_PROFILES).map((profile) => profile.seed.country);
export const countryProfile = (code: CountryCode): CountryProfile => COUNTRY_PROFILES[code];

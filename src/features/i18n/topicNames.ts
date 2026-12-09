import { topicName as polish } from './topicNames.pl';
import { topicName as italian } from './topicNames.it';
import type { CountryCode } from '@/types/country';
export const topicName = (locale: string, id: string, fallback: string, country: CountryCode = 'PL') =>
  (country === 'IT' ? italian : polish)(locale, id, fallback);

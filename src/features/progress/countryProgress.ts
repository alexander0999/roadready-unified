import type { CountryCode } from '@/types/country';
export interface ProgressStorage {
  read: <T>(key: string, fallback: T) => Promise<T>;
  write: <T>(key: string, value: T) => Promise<void>;
}
export const countryProgressKey = (code: CountryCode) => `progress:v2:${code}`;

/** Copy legacy Polish progress once; never erase the recoverable original. */
export async function readCountryProgress<T>(storage: ProgressStorage, code: CountryCode, empty: T): Promise<T> {
  const existing = await storage.read<T | null>(countryProgressKey(code), null);
  if (existing !== null) return existing;
  if (code === 'PL') {
    const legacy = await storage.read<T | null>('progress', null);
    if (legacy !== null) {
      await storage.write(countryProgressKey(code), legacy);
      return legacy;
    }
  }
  return empty;
}

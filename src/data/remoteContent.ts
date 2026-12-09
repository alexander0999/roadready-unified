import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { COUNTRY_PROFILES } from './countryRegistry';
import { CONTENT_NOT_MODIFIED, createCountryContentStore, parseCountryPayload, type CountryPayload } from '@/features/content/countryContentStore';
import { readWebCountryCache, writeWebCountryCache } from '@/features/content/webCountryCache';
import { bundleIsCurrent } from './bundleVersion';
import { KEYS, load } from '@/store/storage';
import type { CountryCode } from '@/types/country';

const cacheFile = (code: CountryCode) => new File(Paths.document, `remote-content-${code}.json`);
async function readCache(code: CountryCode): Promise<unknown> {
  if (Platform.OS === 'web') {
    const current = await readWebCountryCache(code);
    return current ?? (code === 'PL' ? load(KEYS.remoteContent, null) : null);
  }
  for (const file of [cacheFile(code), new File(Paths.document, `remote-content-${code}.previous.json`)]) {
    try {
      if (file.exists) {
        const payload: unknown = JSON.parse(await file.text());
        if (parseCountryPayload(payload, code)) return payload;
      }
    } catch { /* Try the last complete copy before using the bundled seed. */ }
  }
  if (code === 'PL') {
    const legacy = new File(Paths.document, 'remote-content.json');
    if (legacy.exists) return JSON.parse(await legacy.text());
    return load(KEYS.remoteContent, null);
  }
  return null;
}
async function writeCache(code: CountryCode, payload: CountryPayload): Promise<void> {
  if (Platform.OS === 'web') return writeWebCountryCache(code, payload);
  const file = cacheFile(code);
  const temporary = new File(Paths.document, `remote-content-${code}.tmp.json`);
  temporary.create({ overwrite: true }); temporary.write(JSON.stringify(payload));
  if (file.exists) {
    const backup = new File(Paths.document, `remote-content-${code}.previous.json`);
    if (backup.exists) backup.delete();
    file.copy(backup);
    file.delete();
  }
  temporary.move(file);
}
export const remoteContentStore = createCountryContentStore({
  PL: { ...COUNTRY_PROFILES.PL.seed, locales: COUNTRY_PROFILES.PL.locales },
  IT: { ...COUNTRY_PROFILES.IT.seed, locales: COUNTRY_PROFILES.IT.locales },
}, {
  readCache, writeCache,
  fetchPayload: async (code, signal, knownHash) => {
    const url = COUNTRY_PROFILES[code].contentUrl;
    if (await bundleIsCurrent(url.replace(/content\.json$/, 'version.json'), knownHash, fetch, signal)) return CONTENT_NOT_MODIFIED;
    const response = await fetch(url, { cache: 'no-store', signal });
    if (!response.ok) throw new Error(`Content HTTP ${response.status}`);
    return response.json();
  },
});
export const initRemoteContent = (code: CountryCode) => remoteContentStore.initialize(code);
export const getCountryBundle = (code: CountryCode) => remoteContentStore.getSnapshot(code).payload;

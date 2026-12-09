import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { getCountryBundle } from '@/data/remoteContent';
import { EVENTS, track } from '@/features/analytics/analytics';
import { questionAppliesTo, type MediaAsset } from '@/types/content';
import type { CountryCode } from '@/types/country';
import { forCountry, mediaFileName, mediaIdentity } from './mediaIdentity';

export interface MediaPackStatus {
  total: number; cached: number; bytes: number; totalBytes: number;
  downloading: boolean; progress: number | null; failed: number;
}
const empty = (): MediaPackStatus => ({ total: 0, cached: 0, bytes: 0, totalBytes: 0,
  downloading: false, progress: null, failed: 0 });
const snapshots: Record<CountryCode, MediaPackStatus> = { PL: empty(), IT: empty() };
const licences: Record<CountryCode, string> = { PL: 'B', IT: 'B' };
const generations: Record<CountryCode, number> = { PL: 0, IT: 0 };
const listeners = new Set<() => void>();
const controllers = new Map<CountryCode, AbortController>();
const inFlight = new Map<string, Promise<string | null>>();
const directories = new Map<CountryCode, Directory>();

function emit(code: CountryCode, patch: Partial<MediaPackStatus>) {
  const previous = snapshots[code];
  const next = { ...previous, ...patch };
  if ((Object.keys(next) as (keyof MediaPackStatus)[]).every((key) => previous[key] === next[key])) return;
  snapshots[code] = next;
  listeners.forEach((listener) => listener());
}
export const mediaPackStore = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  getSnapshot: (code: CountryCode = 'PL') => snapshots[code],
};
function packDirectory(code: CountryCode): Directory {
  const cached = directories.get(code);
  if (cached?.exists) return cached;
  const dir = new Directory(Paths.document, 'media', code);
  dir.create({ intermediates: true, idempotent: true });
  directories.set(code, dir);
  return dir;
}
function localFile(asset: MediaAsset): File {
  return new File(packDirectory(asset.countryCode ?? 'PL'), mediaFileName(asset));
}
export function cachedUri(asset: MediaAsset): string | null {
  if (Platform.OS === 'web') return null;
  try { const file = localFile(asset); return file.exists ? file.uri : null; }
  catch { return null; }
}
export function packAssets(licence: string, code: CountryCode = 'PL'): MediaAsset[] {
  const bundle = getCountryBundle(code);
  const seen = new Set<string>();
  const assets: MediaAsset[] = [];
  for (const question of bundle.questions) {
    if (!question.mediaId || seen.has(question.mediaId) || !questionAppliesTo(question, licence)) continue;
    const asset = bundle.media[question.mediaId];
    if (asset) { assets.push(forCountry(asset, code)); seen.add(question.mediaId); }
  }
  return assets;
}
export function refreshMediaStatus(licence: string = 'B', code: CountryCode = 'PL'): void {
  licences[code] = licence;
  const assets = packAssets(licence, code);
  let cached = 0; let bytes = 0; let totalBytes = 0;
  for (const asset of assets) {
    totalBytes += asset.bytes ?? 0;
    if (Platform.OS === 'web') continue;
    try { const file = localFile(asset); if (file.exists) { cached += 1; bytes += file.size; } }
    catch { /* An inaccessible asset is counted as missing. */ }
  }
  emit(code, { total: assets.length, cached, bytes, totalBytes });
}
export function ensureAsset(asset: MediaAsset): Promise<string | null> {
  if (Platform.OS === 'web') return Promise.resolve(asset.url);
  const existing = cachedUri(asset);
  if (existing) return Promise.resolve(existing);
  const key = mediaIdentity(asset);
  const running = inFlight.get(key);
  if (running) return running;
  const code = asset.countryCode ?? 'PL';
  const generation = generations[code];
  const target = localFile(asset);
  const download = (async () => {
    try {
      const file = await File.downloadFileAsync(asset.url, target, { idempotent: true });
      if (generation !== generations[code]) { if (file.exists) file.delete(); return null; }
      refreshMediaStatus(licences[code], code);
      return file.uri;
    } catch { return null; }
    finally { inFlight.delete(key); }
  })();
  inFlight.set(key, download);
  return download;
}
export async function downloadMediaPack(licence: string = 'B', code: CountryCode = 'PL'): Promise<void> {
  if (controllers.has(code) || Platform.OS === 'web') return;
  licences[code] = licence;
  const assets = packAssets(licence, code).filter((asset) => !cachedUri(asset));
  const controller = new AbortController();
  controllers.set(code, controller);
  emit(code, { downloading: true, progress: 0, failed: 0 });
  let done = 0; let failed = 0;
  try {
    for (const asset of assets) {
      if (controller.signal.aborted) break;
      const uri = await ensureAsset(asset);
      if (controller.signal.aborted) break;
      done += 1; if (!uri) failed += 1;
      refreshMediaStatus(licence, code);
      emit(code, { progress: done / assets.length, failed });
    }
  } finally {
    controllers.delete(code);
    emit(code, { downloading: false, progress: null });
    refreshMediaStatus(licence, code);
    track(EVENTS.mediaDownloadFinished, { country: code, requested: assets.length, failed,
      size_mb: Math.round(snapshots[code].bytes / (1024 * 1024) * 10) / 10 });
  }
}
export function cancelMediaDownload(code: CountryCode = 'PL'): void { controllers.get(code)?.abort(); }
export function deleteMediaPack(code: CountryCode = 'PL'): void {
  cancelMediaDownload(code);
  generations[code] += 1;
  if (Platform.OS !== 'web') {
    try { const dir = new Directory(Paths.document, 'media', code); if (dir.exists) dir.delete(); }
    catch { /* The status refresh reports any files that could not be removed. */ }
    directories.delete(code);
  }
  refreshMediaStatus(licences[code], code);
}
export interface PreloadProgress { total: number; done: number; failed: number }
type MediaQuestion = { mediaId: string | null; media?: MediaAsset | null };
export function preloadQuestionMedia(questions: MediaQuestion[], onProgress?: (p: PreloadProgress) => void,
  concurrency = 3): Promise<PreloadProgress> {
  const assets = [...new Map(questions.flatMap((q) => q.media ? [q.media] : [])
    .map((asset) => [mediaIdentity(asset), asset])).values()].filter((asset) => !cachedUri(asset));
  const progress: PreloadProgress = { total: Platform.OS === 'web' ? 0 : assets.length, done: 0, failed: 0 };
  onProgress?.({ ...progress });
  if (progress.total === 0) return Promise.resolve(progress);
  let next = 0;
  const worker = async () => {
    while (next < assets.length) {
      const uri = await ensureAsset(assets[next++]);
      progress.done += 1; if (!uri) progress.failed += 1;
      onProgress?.({ ...progress });
    }
  };
  return Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), assets.length) }, worker))
    .then(() => ({ ...progress }));
}
export function prefetchQuestionMedia(questions: MediaQuestion[], concurrency = 2): void {
  void preloadQuestionMedia(questions, undefined, concurrency);
}

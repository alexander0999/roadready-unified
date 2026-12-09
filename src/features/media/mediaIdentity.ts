import type { MediaAsset } from '@/types/content';
import type { CountryCode } from '@/types/country';

/** Country and URL are part of identity: equal admin IDs must never share a file. */
export function mediaIdentity(asset: MediaAsset): string {
  return `${asset.countryCode ?? 'PL'}:${asset.id}:${asset.url}`;
}
export function mediaFileName(asset: MediaAsset): string {
  const key = mediaIdentity(asset);
  let first = 2166136261;
  let second = 5381;
  for (let i = 0; i < key.length; i += 1) {
    first = Math.imul(first ^ key.charCodeAt(i), 16777619);
    second = Math.imul(second, 33) ^ key.charCodeAt(i);
  }
  const hash = (first >>> 0).toString(16) + (second >>> 0).toString(16);
  const id = asset.id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);
  const extension = asset.url.split('?')[0].match(/\.[a-z0-9]{1,5}$/i)?.[0].toLowerCase() ?? '';
  return `${id}-${hash}${extension}`;
}
export function forCountry(asset: MediaAsset, code: CountryCode): MediaAsset {
  return { ...asset, countryCode: code };
}

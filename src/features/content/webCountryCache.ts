import type { CountryCode } from '@/types/country';

/** Large question banks exceed localStorage's quota; IndexedDB stores them as records. */
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('roadready-country-content', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('packages');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Content cache is blocked'));
  });
}
export async function readWebCountryCache(code: CountryCode): Promise<unknown> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('packages', 'readonly');
      const request = transaction.objectStore('packages').get(code);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}
export async function writeWebCountryCache(code: CountryCode, payload: unknown): Promise<void> {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('packages', 'readwrite');
      transaction.objectStore('packages').put(payload, code);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Content cache write aborted'));
    });
  } finally { db.close(); }
}

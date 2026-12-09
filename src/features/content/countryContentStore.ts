import type { ContentBundle, Locale, MockTestConfig } from '@/types/content';
import type { CountryCode } from '@/types/country';

export interface CountryPayload extends ContentBundle { locales: Locale[] }
export interface CountryContentSnapshot {
  payload: CountryPayload; source: 'bundled' | 'cache' | 'remote'; loading: boolean; failed: boolean;
}
export interface CountryContentAdapter {
  readCache: (code: CountryCode) => Promise<unknown>;
  writeCache: (code: CountryCode, payload: CountryPayload) => Promise<void>;
  fetchPayload: (code: CountryCode, signal: AbortSignal, knownHash: string) => Promise<unknown>;
}
export const CONTENT_NOT_MODIFIED = Symbol('content-not-modified');
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
const positiveInteger = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 0;

function validConfig(value: unknown): value is MockTestConfig {
  if (!object(value) || !positiveInteger(value.questionCount) || !positiveInteger(value.timeLimitMinutes)
    || !positiveInteger(value.passMark) || typeof value.allowReview !== 'boolean') return false;
  const maximum = value.maxPoints ?? value.questionCount;
  if (!positiveInteger(maximum) || value.passMark > maximum) return false;
  if (value.timing !== undefined) {
    if (!object(value.timing)) return false;
    for (const category of ['basic', 'specialist']) {
      const timing = value.timing[category];
      if (!object(timing) || !Number.isInteger(timing.readSeconds) || Number(timing.readSeconds) < 0
        || !positiveInteger(timing.answerSeconds)) return false;
    }
  }
  if (value.composition !== undefined) {
    if (!object(value.composition) || !positiveInteger(value.composition.basic)
      || !positiveInteger(value.composition.specialist)
      || value.composition.basic + value.composition.specialist !== value.questionCount) return false;
  }
  if (value.weights !== undefined) {
    if (!object(value.weights) || !object(value.composition)) return false;
    let totalPoints = 0;
    for (const category of ['basic', 'specialist']) {
      const grid = value.weights[category];
      if (!object(grid) || Object.keys(grid).length === 0) return false;
      let count = 0;
      for (const [points, wanted] of Object.entries(grid)) {
        if (!positiveInteger(Number(points)) || !positiveInteger(wanted)) return false;
        count += wanted; totalPoints += Number(points) * wanted;
      }
      if (count !== value.composition[category]) return false;
    }
    if (totalPoints !== maximum) return false;
  }
  return true;
}

/** Reject malformed or wrong-country packages before caching or exposing them. */
export function parseCountryPayload(value: unknown, expected: CountryCode): CountryPayload | null {
  if (!object(value) || !object(value.country) || value.country.code !== expected
    || !validConfig(value.country.mockTest) || typeof value.country.name !== 'string'
    || typeof value.country.flagEmoji !== 'string' || typeof value.country.legalNotice !== 'string'
    || typeof value.versionHash !== 'string' || !value.versionHash
    || !Array.isArray(value.questions) || !value.questions.length || !Array.isArray(value.topics)
    || !Array.isArray(value.locales) || !object(value.translations)) return null;
  const topics = new Set<string>();
  for (const topic of value.topics) {
    if (!object(topic) || typeof topic.id !== 'string' || topics.has(topic.id) || typeof topic.name !== 'string') return null;
    topics.add(topic.id);
  }
  const questions = new Set<string>();
  for (const q of value.questions) {
    if (!object(q) || typeof q.id !== 'string' || questions.has(q.id) || !topics.has(String(q.topicId))
      || typeof q.text !== 'string' || typeof q.explanation !== 'string'
      || !['single_choice', 'case_study', 'hazard_video'].includes(String(q.type))
      || !Array.isArray(q.options) || q.options.length < 2
      || !q.options.every((o: unknown) => object(o) && typeof o.id === 'string' && typeof o.text === 'string')
      || new Set(q.options.map((o) => o.id)).size !== q.options.length
      || !q.options.some((o) => o.id === q.correctOptionId)
      || (q.category !== undefined && q.category !== 'basic' && q.category !== 'specialist')
      || (q.points !== undefined && !positiveInteger(q.points))
      || (q.licences !== undefined && (!Array.isArray(q.licences) || !q.licences.every((c: unknown) => typeof c === 'string')))) return null;
    questions.add(q.id);
  }
  for (const locale of value.locales) {
    if (!object(locale) || typeof locale.code !== 'string' || typeof locale.nameNative !== 'string'
      || typeof locale.nameEnglish !== 'string' || !['ltr', 'rtl'].includes(String(locale.direction))) return null;
  }
  for (const translations of Object.values(value.translations)) {
    if (!object(translations)) return null;
    for (const translation of Object.values(translations)) {
      if (!object(translation) || typeof translation.text !== 'string' || typeof translation.explanation !== 'string'
        || (translation.options !== undefined && (!object(translation.options)
          || !Object.values(translation.options).every((text) => typeof text === 'string')))) return null;
    }
  }
  if (value.media !== undefined && !object(value.media)) return null;
  for (const media of Object.values(value.media ?? {})) {
    if (!object(media) || typeof media.id !== 'string' || !['image', 'video'].includes(String(media.type))
      || typeof media.url !== 'string' || !/^https:\/\//.test(media.url)) return null;
  }
  return { ...value, media: value.media ?? {} } as unknown as CountryPayload;
}

/** Requests only update their own country's immutable snapshot. */
export function createCountryContentStore(seeds: Record<CountryCode, CountryPayload>, adapter: CountryContentAdapter) {
  const snapshots: Record<CountryCode, CountryContentSnapshot> = {
    PL: { payload: seeds.PL, source: 'bundled', loading: false, failed: false },
    IT: { payload: seeds.IT, source: 'bundled', loading: false, failed: false },
  };
  const listeners = new Set<() => void>();
  const inflight = new Map<CountryCode, Promise<void>>();
  const initialized = new Set<CountryCode>();
  let version = 0;
  const emit = (code: CountryCode, patch: Partial<CountryContentSnapshot>) => {
    snapshots[code] = { ...snapshots[code], ...patch };
    version += 1; listeners.forEach((listener) => listener());
  };
  const initialize = (code: CountryCode, refresh = false): Promise<void> => {
    const running = inflight.get(code);
    if (running) return running;
    if (initialized.has(code) && !refresh) return Promise.resolve();
    emit(code, { loading: true, failed: false });
    const task = (async () => {
      if (!initialized.has(code)) {
        try {
          const cached = parseCountryPayload(await adapter.readCache(code), code);
          if (cached) emit(code, { payload: cached, source: 'cache' });
        } catch { /* A damaged cache must not prevent a fresh download. */ }
      }
      initialized.add(code);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20_000);
      try {
        const response = await adapter.fetchPayload(code, controller.signal, snapshots[code].payload.versionHash);
        if (response === CONTENT_NOT_MODIFIED) { emit(code, { failed: false }); return; }
        const payload = parseCountryPayload(response, code);
        if (!payload) throw new Error('Invalid country package');
        emit(code, { payload, source: 'remote', failed: false });
        try { await adapter.writeCache(code, payload); } catch { /* Keep usable content in memory. */ }
      } catch { emit(code, { failed: true }); }
      finally { clearTimeout(timeout); emit(code, { loading: false }); }
    })();
    inflight.set(code, task);
    void task.finally(() => inflight.delete(code));
    return task;
  };
  return {
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getVersion: () => version,
    getSnapshot: (code: CountryCode) => snapshots[code],
    initialize,
  };
}

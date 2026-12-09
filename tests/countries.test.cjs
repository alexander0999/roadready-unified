const { test } = require('node:test');
const assert = require('node:assert/strict');
const { COUNTRY_PROFILES } = require('../src/data/countryRegistry.ts');
const { CONTENT_NOT_MODIFIED, createCountryContentStore, parseCountryPayload } = require('../src/features/content/countryContentStore.ts');
const { readCountryProgress, countryProgressKey } = require('../src/features/progress/countryProgress.ts');
const { migrateCountrySettings, applyCountrySettingsPatch } = require('../src/features/settings/countryPreferences.ts');
const { buildExamPaper, canBuildExam } = require('../src/features/practice/examPaper.ts');
const { decorateQuestion } = require('../src/features/content/decorateQuestion.ts');
const { mockSession, questionClock, scoreMockSession } = require('../src/features/practice/mockSession.ts');
const { mediaFileName } = require('../src/features/media/mediaIdentity.ts');
const { examLocales, studyLocales } = require('../src/features/i18n/locales.ts');
const { translate } = require('../src/features/i18n/translate.ts');
const seeds = Object.fromEntries(Object.entries(COUNTRY_PROFILES).map(([code, p]) => [code, { ...p.seed, locales: p.locales }]));
const defaults = { countryCode: 'PL', countryChosen: false, countryPreferences: {}, questionLocale: 'pl',
  localeCode: null, licenceCategory: 'B', licenceChosen: false, examDate: null, uiLocale: 'ru', onboarded: false };
function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, writes: [], async read(key, fallback) { return data.has(key) ? structuredClone(data.get(key)) : fallback; },
    async write(key, value) { this.writes.push(key); data.set(key, structuredClone(value)); } };
}
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };

test('country packages have distinct banks, exam languages, and licence catalogues', () => {
  assert.notEqual(seeds.PL.country.code, seeds.IT.country.code);
  assert.deepEqual(examLocales('IT').map((l) => l.code), ['it', 'de', 'fr']);
  assert.deepEqual(examLocales('PL').map((l) => l.code), ['pl', 'en', 'de', 'uk']);
  assert.ok(!studyLocales('IT').some((l) => l.code === 'pl'));
  assert.ok(!COUNTRY_PROFILES.IT.licences.some((l) => l.code === 'C'));
});
test('fresh install requires country selection; legacy Polish settings keep onboarding and preferences', () => {
  assert.equal(migrateCountrySettings(null, defaults).countryChosen, false);
  const migrated = migrateCountrySettings({ countryCode: 'PL', onboarded: true, licenceChosen: true,
    licenceCategory: 'C', localeCode: 'en', examDate: '2027-01-10' }, defaults);
  assert.equal(migrated.countryChosen, true);
  assert.equal(migrated.questionLocale, 'en');
  assert.equal(migrated.localeCode, null);
  assert.equal(migrated.licenceCategory, 'C');
  assert.equal(migrated.onboarded, true);
  assert.equal(migrated.studySetupComplete, true);
  assert.equal(migrated.examDate, '2027-01-10');
});
test('PL to IT to PL restores country preferences without changing shared settings', () => {
  const pl = applyCountrySettingsPatch(defaults, { countryChosen: true, licenceCategory: 'C', licenceChosen: true,
    questionLocale: 'en', localeCode: 'ru', examDate: '2027-02-01' });
  const it = applyCountrySettingsPatch(pl, { countryCode: 'IT' });
  assert.equal(it.questionLocale, 'it'); assert.equal(it.licenceCategory, 'B'); assert.equal(it.examDate, null);
  assert.equal(it.studySetupComplete, false);
  const itConfigured = applyCountrySettingsPatch(it, { questionLocale: 'fr', localeCode: 'ro', licenceChosen: true });
  const returned = applyCountrySettingsPatch(itConfigured, { countryCode: 'PL' });
  assert.equal(returned.questionLocale, 'en'); assert.equal(returned.licenceCategory, 'C');
  assert.equal(returned.localeCode, 'ru'); assert.equal(returned.examDate, '2027-02-01');
  assert.equal(returned.uiLocale, 'ru');
  assert.equal(applyCountrySettingsPatch(returned, { countryCode: 'IT' }).questionLocale, 'fr');
});
test('legacy progress is copied once and its original is retained; Italy never imports it', async () => {
  const original = { totalXp: 123, savedQuestionIds: ['same-id'], mockAttempts: [{ score: 70 }] };
  const storage = memory({ progress: original });
  assert.deepEqual(await readCountryProgress(storage, 'PL', {}), original);
  assert.deepEqual(storage.data.get('progress'), original);
  await storage.write(countryProgressKey('PL'), { totalXp: 500 });
  assert.deepEqual(await readCountryProgress(storage, 'PL', {}), { totalXp: 500 });
  assert.deepEqual(await readCountryProgress(storage, 'IT', {}), {});
  await storage.write(countryProgressKey('IT'), { totalXp: 7 });
  assert.equal((await readCountryProgress(storage, 'PL', {})).totalXp, 500);
});
test('failed migration writes leave the legacy data intact and can be retried', async () => {
  const storage = memory({ progress: { totalXp: 400 } });
  const write = storage.write.bind(storage);
  storage.write = async () => { throw new Error('disk full'); };
  await assert.rejects(readCountryProgress(storage, 'PL', {}), /disk full/);
  assert.deepEqual(storage.data.get('progress'), { totalXp: 400 });
  assert.equal(storage.data.has(countryProgressKey('PL')), false);
  storage.write = write;
  assert.deepEqual(await readCountryProgress(storage, 'PL', {}), { totalXp: 400 });
});
test('package validator accepts source seeds and rejects a wrong country, duplicate IDs, and malformed rules', () => {
  assert.ok(parseCountryPayload(seeds.PL, 'PL')); assert.ok(parseCountryPayload(seeds.IT, 'IT'));
  assert.equal(parseCountryPayload(seeds.PL, 'IT'), null);
  const duplicate = structuredClone(seeds.IT); duplicate.questions.push(duplicate.questions[0]);
  assert.equal(parseCountryPayload(duplicate, 'IT'), null);
  const malformed = structuredClone(seeds.PL); malformed.country.mockTest.maxPoints = 1;
  assert.equal(parseCountryPayload(malformed, 'PL'), null);
});
test('late Polish request cannot replace Italian content; duplicate requests are shared', async () => {
  const requests = { PL: deferred(), IT: deferred() }; const cache = memory(); const calls = [];
  const store = createCountryContentStore(seeds, { readCache: (code) => cache.read(code, null),
    writeCache: (code, p) => cache.write(code, p), fetchPayload: (code) => { calls.push(code); return requests[code].promise; } });
  const polish = store.initialize('PL'); assert.equal(store.initialize('PL'), polish);
  const italian = store.initialize('IT');
  await new Promise((resolve) => setImmediate(resolve));
  requests.IT.resolve({ ...seeds.IT, versionHash: 'new-it' }); await italian;
  requests.PL.resolve({ ...seeds.PL, versionHash: 'late-pl' }); await polish;
  assert.equal(store.getSnapshot('IT').payload.versionHash, 'new-it');
  assert.equal(store.getSnapshot('PL').payload.versionHash, 'late-pl');
  assert.deepEqual(calls.sort(), ['IT', 'PL']);
});
test('offline start keeps valid cached data; wrong-country response never overwrites cache', async () => {
  const cached = { ...seeds.IT, versionHash: 'saved-it' }; const cache = memory({ IT: cached });
  let fail = true;
  const store = createCountryContentStore(seeds, { readCache: (code) => cache.read(code, null),
    writeCache: (code, p) => cache.write(code, p), fetchPayload: async () => { if (fail) throw new Error('offline'); return seeds.PL; } });
  await store.initialize('IT'); assert.equal(store.getSnapshot('IT').payload.versionHash, 'saved-it');
  assert.equal(store.getSnapshot('IT').failed, true);
  fail = false; await store.initialize('IT', true);
  assert.equal(cache.data.get('IT').versionHash, 'saved-it'); assert.equal(cache.writes.length, 0);
});
test('an unchanged version reuses the cached package without another write', async () => {
  const cache = memory({ PL: { ...seeds.PL, versionHash: 'unchanged' } });
  let checkedHash;
  const store = createCountryContentStore(seeds, { readCache: (code) => cache.read(code, null),
    writeCache: (code, p) => cache.write(code, p), fetchPayload: async (_code, _signal, hash) => {
      checkedHash = hash; return CONTENT_NOT_MODIFIED;
    } });
  await store.initialize('PL');
  assert.equal(checkedHash, 'unchanged'); assert.equal(cache.writes.length, 0);
  assert.equal(store.getSnapshot('PL').source, 'cache'); assert.equal(store.getSnapshot('PL').failed, false);
});
test('native plugin configuration explicitly disables background audio and keeps Polish store identity', () => {
  const config = require('../app.json').expo;
  assert.equal(config.name, 'RoadReady');
  assert.equal(config.ios.bundleIdentifier, 'com.astonio.roadreadypl');
  const plugins = new Map(config.plugins.filter(Array.isArray));
  assert.equal(plugins.get('expo-audio').enableBackgroundPlayback, false);
  assert.equal(plugins.get('expo-audio').enableBackgroundRecording, false);
  assert.equal(plugins.get('expo-video').supportsBackgroundPlayback, false);
  assert.equal(plugins.get('expo-video').supportsPictureInPicture, false);
});
test('exam papers follow each country composition, scoring, and complete-bank requirements', () => {
  const pl = seeds.PL; const it = seeds.IT;
  const paper = buildExamPaper(pl.questions, pl.country.mockTest, () => 0.42);
  assert.equal(paper.length, 32); assert.equal(new Set(paper.map((q) => q.id)).size, 32);
  assert.equal(paper.reduce((sum, q) => sum + (q.points ?? 1), 0), 74);
  assert.ok(paper.slice(0, 20).every((q) => q.category === 'basic'));
  assert.ok(paper.slice(20).every((q) => q.category === 'specialist'));
  const italian = buildExamPaper(it.questions, it.country.mockTest, () => 0.42);
  assert.equal(italian.length, 30);
  assert.equal(canBuildExam(it.questions.slice(0, 3), it.country.mockTest), false);
  assert.deepEqual(buildExamPaper(pl.questions.slice(0, 3), pl.country.mockTest), []);
});
test('translation fallback keeps the actual speech language and country-specific answer labels', () => {
  const q = seeds.IT.questions[0];
  const displayed = decorateQuestion(q, seeds.IT, 'IT', 'de', 'ro');
  assert.equal(displayed.textLocale, 'it');
  assert.equal(displayed.text, q.text);
  assert.ok(displayed.options.some((o) => o.text === 'Vero'));
  const again = decorateQuestion(displayed, seeds.IT, 'IT', 'it', null);
  assert.equal(again.text, q.text);
});
test('exam sessions freeze country rules, reject invalid answers, and reset on a country switch', () => {
  const config = structuredClone(seeds.PL.country.mockTest);
  const questions = buildExamPaper(seeds.PL.questions, config).map((q) => decorateQuestion(q, seeds.PL, 'PL', 'pl', null));
  mockSession.start(questions, config, 'PL');
  config.passMark = 1;
  assert.equal(mockSession.getState().config.passMark, 68);
  const initial = mockSession.getState();
  assert.equal(questionClock(initial, initial.questionStartedAt + 1000).phase, 'reading');
  mockSession.goTo(1); mockSession.goTo(0); assert.equal(mockSession.getState().index, 1);
  mockSession.answer('not-a-question', 'bad'); assert.deepEqual(mockSession.getState().answers, {});
  assert.equal(scoreMockSession(mockSession.getState(), 68).passed, false);
  mockSession.reset(); assert.equal(mockSession.getState().countryCode, null); assert.equal(mockSession.getState().questions.length, 0);
  const it = buildExamPaper(seeds.IT.questions, seeds.IT.country.mockTest).map((q) => decorateQuestion(q, seeds.IT, 'IT', 'it', null));
  mockSession.start(it, seeds.IT.country.mockTest, 'IT');
  assert.equal(questionClock(mockSession.getState()), null);
  mockSession.goTo(2); mockSession.goTo(0); assert.equal(mockSession.getState().index, 0); mockSession.reset();
});
test('equal media IDs in different countries or at changed URLs use distinct safe file names', () => {
  const asset = { id: '../image', url: 'https://example.com/picture.jpg', countryCode: 'PL' };
  const pl = mediaFileName(asset);
  assert.notEqual(pl, mediaFileName({ ...asset, countryCode: 'IT' }));
  assert.notEqual(pl, mediaFileName({ ...asset, url: 'https://example.com/replaced.jpg' }));
  assert.ok(!pl.includes('/')); assert.ok(!pl.includes('..'));
});
test('country-specific copy stays with the exam rather than the interface language', () => {
  assert.notEqual(translate('en', 'qLang.note', undefined, 'PL'), translate('en', 'qLang.note', undefined, 'IT'));
  assert.equal(translate('ru', 'country.IT', undefined, 'PL'), 'Италия');
  assert.equal(translate('it', 'question.true', undefined, 'IT'), 'Vero');
});

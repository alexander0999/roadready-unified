import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { deviceUiLocale, findLocale, findUiLocale, isExamLanguage } from '@/features/i18n/locales';
import { translate } from '@/features/i18n/translate';
import { cancelDailyReminder, hasNotificationPermission, scheduleDailyReminder } from '@/features/notifications/reminders';
import { KEYS, loadStrict, saveStrict } from './storage';
import { applyCountrySettingsPatch, migrateCountrySettings, type CountrySettings } from '@/features/settings/countryPreferences';

export interface Settings extends CountrySettings {
  onboarded: boolean;
  /**
   * The language the questions themselves are shown in — one of the four the
   * exam can be sat in (see EXAM_LANGUAGES). This is the line on top of every
   * card, and it is what the candidate will be reading at WORD.
   */
  questionLocale: string;
  /**
   * The language shown UNDER the question, as a study aid. null = none.
   *
   * Only a language the exam cannot be sat in — Russian, Spanish, Turkish.
   * It pairs with whichever of the four exam languages is on top, which is
   * the point of the split: Russian under Ukrainian, Turkish under English.
   */
  localeCode: string | null;
  /**
   * The licence the learner is going for — 'B' for a car, 'A' for a
   * motorcycle, 'C' for a lorry… The exam paper has the same shape for every
   * category; what changes is which questions are in the hat, and this is
   * what picks them (see ContentProvider). Same codes as the catalogue.
   */
  licenceCategory: string;
  /** The first-launch category step has been answered (or Settings used). */
  licenceChosen: boolean;
  /**
   * Language of the app's own interface, which is a separate choice from the
   * translation shown under a question: someone sitting the exam in Polish may
   * still want the app in Ukrainian.
   *
   * null = follow the device. Stored as null rather than as the resolved code
   * so that changing the phone's language keeps working afterwards.
   */
  uiLocale: string | null;
  /**
   * Colour scheme. 'dark' by default rather than 'system': the app was
   * designed dark-first and that is the look it is sold on; light is an
   * opt-in for people who read better on white, 'system' for those who
   * want the phone's schedule to decide.
   */
  themeMode: 'dark' | 'light' | 'system';
  examDate: string | null;
  displayName: string;
  firstLaunchAt: string;
  dailyReminder: boolean;
  reminderTime: string;
  questionOfTheDay: boolean;
  autoReadQuestions: boolean;
  voiceSpeed: number;
  hapticsEnabled: boolean;
  /** Whether the "Tap anywhere to continue" splash has ever been dismissed.
   *  It's the app's routing gate (app/index.tsx also decides onboarding vs
   *  tabs there), so it can't just be skipped outright — but the tap
   *  itself should only be asked for once, on the very first launch. */
  hasSeenSplash: boolean;
}

const DEFAULTS: Settings = {
  onboarded: false,
  countryCode: 'PL',
  countryChosen: false,
  countryPreferences: {},
  studySetupComplete: false,
  questionLocale: 'pl',
  localeCode: null,
  licenceCategory: 'B',
  licenceChosen: false,
  uiLocale: null,
  themeMode: 'dark',
  examDate: null,
  // Empty, not 'Learner': the placeholder is translated at display time
  // below, so a Polish learner is not greeted by an English noun.
  displayName: '',
  firstLaunchAt: new Date().toISOString(),
  // Defaults off, not on: nothing ever requests the OS notification
  // permission at first launch, so an "on" default here would show the
  // toggle as enabled while no reminder is actually scheduled until the user
  // visits Settings and flips it themselves (see onToggleDailyReminder,
  // which is the only place permission is requested).
  dailyReminder: false,
  reminderTime: '20:00',
  questionOfTheDay: true,
  autoReadQuestions: false,
  voiceSpeed: 1,
  hapticsEnabled: true,
  hasSeenSplash: false,
};

interface SettingsContextValue extends Settings {
  ready: boolean;
  storageError: boolean;
  retryStorage: () => void;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  /** Convenience: a second language is selected, and it differs from the first. */
  translationEnabled: boolean;
  /** Native name of the language the questions are shown in. */
  questionLocaleName: string;
  localeDirection: 'ltr' | 'rtl';
  /** Native name of the second language, empty when there is none. */
  localeName: string;
  /** Interface language actually in force, with the device fallback resolved. */
  uiLocaleCode: string;
  uiLocaleName: string;
  daysUntilExam: number | null;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/**
 * Settings written by an older build, brought up to date on load.
 *
 * `localeCode` used to carry both jobs. Choosing English there meant "show the
 * questions in English instead of Polish", because an exam language replaced
 * the original; choosing Russian meant "show Russian underneath the Polish".
 * They are two settings now, so an exam language stored in the old field moves
 * to the field that means what it used to do — anyone who picked English keeps
 * seeing English questions, not English-under-Polish.
 *
 * Gated on the ABSENCE of questionLocale, which is what makes the blob an old
 * one, and not on the value of localeCode: "Ukrainian questions with the
 * Polish underneath" is a perfectly ordinary setting now, and a migration
 * that looked only at localeCode would undo it on every single launch.
 *
 * Runs on the raw stored object, before DEFAULTS are merged in — merging
 * first would give every blob a questionLocale and there would be nothing
 * left to recognise.
 */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const settingsRef = useRef(DEFAULTS);

  // Midnight of the current day, kept in state rather than read during render.
  // The days-to-exam counter used to take Date.now() inside the memo below,
  // which froze it to whenever that memo last ran: an app left open overnight
  // went on saying the exam was in the same number of days it was yesterday.
  // The foreground event is the only moment the date can have moved under a
  // running app, so that is when it is re-read.
  const [today, setToday] = useState(() => new Date().setHours(0, 0, 0, 0));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(new Date().setHours(0, 0, 0, 0));
    });
    return () => sub.remove();
  }, []);
  // Patches made before storage has been read. Persisting one of those
  // straight away would write DEFAULTS-plus-patch over whatever is stored:
  // a cold start that lands on the paywall and calls update({ onboarded })
  // used to erase the chosen translation language that way. They are held
  // here and folded into the loaded settings instead.
  const readyRef = useRef(false);
  const pendingRef = useRef<Partial<Settings>>({});

  const failedWrite = useRef(false);
  const persistSettings = useCallback((next: Settings) => {
    void saveStrict(KEYS.settings, next).then(() => {
      if (failedWrite.current) { failedWrite.current = false; setStorageError(false); setReady(true); }
    }).catch(() => { failedWrite.current = true; setStorageError(true); setReady(false); });
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadStrict<Partial<Settings> | null>(KEYS.settings, null).then((stored) => {
      if (cancelled) return;
      const loaded = migrateCountrySettings(stored, DEFAULTS);
      const next = applyCountrySettingsPatch(loaded, pendingRef.current);
      if (Object.keys(pendingRef.current).length) persistSettings(next);
      pendingRef.current = {};
      readyRef.current = true;
      settingsRef.current = next;
      setSettings(next);
      setStorageError(false);
      setReady(true);
    }).catch(() => { if (!cancelled) setStorageError(true); });
    return () => { cancelled = true; };
  }, [loadAttempt, persistSettings]);
  const retryStorage = useCallback(() => {
    if (failedWrite.current) persistSettings(settingsRef.current);
    else { setStorageError(false); setLoadAttempt((n) => n + 1); }
  }, [persistSettings]);

  // Keeps the OS-scheduled notification in sync with the stored intent —
  // reruns on every relevant change, and once more on cold start in case the
  // schedule was lost (reinstall, OS notification-store reset). Only checks
  // the existing permission; never prompts here (see settings/index.tsx's
  // switch handler for the actual permission request).
  useEffect(() => {
    if (!ready) return;
    (async () => {
      if (!settings.dailyReminder) {
        await cancelDailyReminder();
        return;
      }
      if (await hasNotificationPermission()) {
        await scheduleDailyReminder(settings.reminderTime, settings.uiLocale ?? deviceUiLocale());
      }
    })();
    // uiLocale is in here because the notification's text is written when it
    // is scheduled: changing the interface language has to reschedule it, or
    // tomorrow's reminder arrives in yesterday's language.
  }, [ready, settings.dailyReminder, settings.reminderTime, settings.uiLocale]);

  const update = useCallback((patch: Partial<Settings>) => {
    if (!readyRef.current) {
      pendingRef.current = { ...pendingRef.current, ...patch };
      setSettings((prev) => ({ ...prev, ...patch }));
      return;
    }
    const next = applyCountrySettingsPatch(settingsRef.current, patch);
    settingsRef.current = next;
    setSettings(next);
    persistSettings(next);
  }, [persistSettings]);

  const reset = useCallback(() => {
    const fresh = { ...DEFAULTS, firstLaunchAt: new Date().toISOString() };
    settingsRef.current = fresh;
    setSettings(fresh);
    persistSettings(fresh);
  }, [persistSettings]);

  const value = useMemo<SettingsContextValue>(() => {
    const questionLocale = isExamLanguage(settings.questionLocale, settings.countryCode) ? settings.questionLocale : (settings.countryCode === 'IT' ? 'it' : 'pl');
    // Only a language the exam cannot be sat in can be the second line: the
    // other three are shown alone, the way Polish always has been.
    const locale = isExamLanguage(settings.localeCode, settings.countryCode) ? null : findLocale(settings.localeCode, settings.countryCode);
    const uiLocaleCode = settings.uiLocale ?? deviceUiLocale();
    let daysUntilExam: number | null = null;
    if (settings.examDate) {
      // Rounded, not ceiled: both ends are local midnights, so the gap between
      // them is a whole number of days — except across a clock change, where it
      // comes out an hour short or an hour long. Poland puts its clocks back on
      // 25 October, and ceil turned that extra hour into an extra day: an exam
      // six days out read as seven. Rounding lands on the right day either way.
      const diff = new Date(settings.examDate).setHours(0, 0, 0, 0) - today;
      daysUntilExam = Math.max(0, Math.round(diff / 86_400_000));
    }
    return {
      ...settings,
      ready,
      storageError,
      retryStorage,
      // Derived, so no screen has to know the stored value can be empty.
      displayName: settings.displayName || translate(uiLocaleCode, 'profile.defaultName'),
      update,
      reset,
      questionLocale,
      // The effective setting, not the stored one: a stored exam language is
      // ignored rather than shown twice, and every consumer reads it from
      // here so no screen has to know that rule.
      localeCode: locale?.code ?? null,
      translationEnabled: !!locale,
      questionLocaleName: findLocale(questionLocale, settings.countryCode)?.nameNative ?? questionLocale,
      localeDirection: locale?.direction ?? 'ltr',
      localeName: locale?.nameNative ?? '',
      uiLocaleCode,
      uiLocaleName: findUiLocale(uiLocaleCode)?.nameNative ?? uiLocaleCode,
      daysUntilExam,
    };
  }, [settings, ready, storageError, retryStorage, update, reset, today]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}

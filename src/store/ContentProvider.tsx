import React, { createContext, useCallback, useContext, useMemo } from 'react';

import { COUNTRIES } from '@/data/countryRegistry';
import { remoteContentStore } from '@/data/remoteContent';
import { useCountryBundle } from '@/features/content/useCountryBundle';
import { decorateQuestion } from '@/features/content/decorateQuestion';
import { buildExamPaper, canBuildExam } from '@/features/practice/examPaper';
import { drawVaried, spreadFigures } from '@/features/practice/lessonOrder';
import { topicName } from '@/features/i18n/topicNames';
import { LESSON_SIZE } from '@/constants/rules';
import {
  questionAppliesTo,
  type Country,
  type DisplayQuestion,
  type Question,
  type Topic,
} from '@/types/content';
import { useSettings } from './SettingsProvider';
import { useSubscription } from './SubscriptionProvider';

/**
 * Single point of access to content. Screens never touch the bundle directly —
 * this layer decides whether a translation is attached, based on the selected
 * language AND the subscription tier (translation is a Pro feature).
 *
 * The bundled demo-bundle.ts is only the seed/fallback now — on mount this
 * fetches content.json from Firebase Hosting (see src/data/remoteContent.ts)
 * and swaps it in if newer, so content can change without an app-store
 * release. Screens stay unchanged either way, they only ever go through
 * useContent().
 */

/**
 * The question as the catalogue wrote it: Polish, in the shape a translation
 * has, so the two can be used interchangeably below.
 */
interface ContentContextValue {
  country: Country;
  countries: Country[];
  topics: Topic[];
  getTopic: (topicId: string) => Topic | undefined;
  getQuestion: (id: string) => DisplayQuestion | undefined;
  questionsForTopic: (topicId: string) => Question[];
  /** Questions for lesson N (0-based) of a topic. */
  lessonQuestions: (topicId: string, lessonIndex: number) => DisplayQuestion[];
  randomQuestions: (count: number) => DisplayQuestion[];
  mockQuestions: () => DisplayQuestion[];
  decorate: (q: Question) => DisplayQuestion;
  canStartMock: boolean;
  contentLoading: boolean;
  contentFailed: boolean;
  contentSource: 'bundled' | 'cache' | 'remote';
  refreshContent: () => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { localeCode, questionLocale, countryCode, licenceCategory, uiLocaleCode } = useSettings();
  const { can } = useSubscription();
  const snapshot = useCountryBundle();
  const bundle = snapshot.payload;
  const showTranslation = !!localeCode && localeCode !== questionLocale && can('translation');
  const decorate = useCallback((q: Question): DisplayQuestion =>
    decorateQuestion(q, bundle, countryCode, questionLocale, showTranslation ? localeCode : null),
    [bundle, countryCode, questionLocale, showTranslation, localeCode]);
  const value = useMemo<ContentContextValue>(() => {
    const country = bundle.country;

    // The bank for the licence the learner is going for. The exam paper is
    // the same shape for every category — 20 basic, 12 specialist, 74 points —
    // but a lorry candidate is asked about tachographs and a motorcyclist
    // about counter-steering, so every draw below comes from this list, not
    // from the whole catalogue. Sections with nothing in them for this
    // licence disappear from the map rather than sitting there empty.
    const bank = bundle.questions.filter((q) => questionAppliesTo(q, licenceCategory));
    // Section names follow the interface language, not the question language:
    // they are navigation, and a map of Polish headings is unreadable to the
    // learner the app exists for. Falls back to the bundle's Polish for any
    // id the catalogue in topicNames.ts does not know.
    const named = (t: Topic): Topic => ({ ...t, name: topicName(uiLocaleCode, t.id, t.name, countryCode) });
    const topics = bundle.topics.filter((t) => bank.some((q) => q.topicId === t.id)).map(named);

    const questionsForTopic = (topicId: string) => bank.filter((q) => q.topicId === topicId);

    const shuffled = (source: Question[], count: number) => drawVaried(source, count);
    const orders = new Map<string, Question[]>();
    const orderedTopic = (id: string) => {
      let questions = orders.get(id);
      if (!questions) { questions = spreadFigures(questionsForTopic(id)); orders.set(id, questions); }
      return questions;
    };

    return {
      country,
      countries: COUNTRIES.map((c) => remoteContentStore.getSnapshot(c.code as typeof countryCode).payload.country),
      topics,
      getTopic: (topicId) => {
        const topic = bundle.topics.find((t) => t.id === topicId);
        return topic ? named(topic) : undefined;
      },
      // By id, from the whole catalogue: a saved or wrong question stays
      // reachable after a change of licence category.
      getQuestion: (id) => {
        const q = bundle.questions.find((x) => x.id === id);
        return q ? decorate(q) : undefined;
      },
      questionsForTopic,
      lessonQuestions: (topicId, lessonIndex) =>
        orderedTopic(topicId)
          .slice(lessonIndex * LESSON_SIZE, lessonIndex * LESSON_SIZE + LESSON_SIZE)
          .map(decorate),
      // Quick Quiz draws from the whole bank, which is what the exam does from
      // the first day. It used to be restricted to topics unlocked on the Learn
      // map, back when the map gated them sequentially; with that gate gone
      // there is nothing left to respect, and holding questions back would only
      // make the quiz an easier exam than the real one.
      randomQuestions: (count) => shuffled(bank, count).map(decorate),
      mockQuestions: () => buildExamPaper(bank, country.mockTest).map(decorate),
      canStartMock: canBuildExam(bank, country.mockTest),
      contentLoading: snapshot.loading,
      contentFailed: snapshot.failed,
      contentSource: snapshot.source,
      refreshContent: () => { void remoteContentStore.initialize(countryCode, true); },

      decorate,
    };
    // Deliberately not depending on `progress` as a whole: it gets a new
    // identity on every recordAnswer (any question answered anywhere), and
    // that used to redraw an in-progress Quick Quiz's entire question set out
    // from under the learner mid-session (see randomQuestions above). Topic
    // unlock state only ever changes via completeLesson touching
    // `state.lessons`, so that's the one thing worth reacting to here.
  }, [countryCode, licenceCategory, uiLocaleCode, decorate, bundle, snapshot]);

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
}

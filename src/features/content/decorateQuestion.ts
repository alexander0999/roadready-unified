import { countryProfile } from '@/data/countryRegistry';
import { translate } from '@/features/i18n/translate';
import type { ContentBundle, DisplayQuestion, Question, QuestionTranslation } from '@/types/content';
import type { CountryCode } from '@/types/country';

export function decorateQuestion(q: Question, bundle: ContentBundle, country: CountryCode,
  questionLocale: string, translationLocale: string | null): DisplayQuestion {
  const original = countryProfile(country).originalLocale;
  const source: QuestionTranslation = 'source' in q ? (q as DisplayQuestion).source : {
    text: q.text, options: Object.fromEntries(q.options.map((o) => [o.id, o.text])), explanation: q.explanation,
  };
  const inLocale = (locale: string) => locale === original ? source : bundle.translations[locale]?.[q.id] ?? null;
  const base = inLocale(questionLocale) ?? source;
  const textLocale = base === source ? original : questionLocale;
  const verdict = (id: string, locale: string) => country === 'IT' && (id === 'V' || id === 'F')
    ? translate(locale, id === 'V' ? 'question.true' : 'question.false', undefined, country) : null;
  const rawTranslation = translationLocale && translationLocale !== textLocale ? inLocale(translationLocale) : null;
  const translation = rawTranslation && translationLocale ? { ...rawTranslation,
    options: Object.fromEntries(q.options.map((o) => [o.id,
      rawTranslation.options?.[o.id] ?? verdict(o.id, translationLocale) ?? source.options[o.id]])),
  } : null;
  return { ...q, source, text: base.text, explanation: base.explanation || source.explanation,
    options: q.options.map((o) => ({ ...o,
      text: base.options?.[o.id] ?? verdict(o.id, textLocale) ?? source.options[o.id] ?? o.text })),
    textLocale, translation, media: q.mediaId && bundle.media[q.mediaId]
      ? { ...bundle.media[q.mediaId], countryCode: country } : null };
}

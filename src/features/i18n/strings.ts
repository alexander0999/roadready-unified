import { CATALOGUES as PL, EN as PL_EN } from './strings.pl';
import { CATALOGUES as IT, EN as IT_EN } from './strings.it';
import type { CountryCode } from '@/types/country';

const COMMON_EN = {
  'country.intro': 'Choose the country where you will take your driving test. You can switch later without losing progress.',
  'country.switchSafe': 'Your progress in each country is saved separately. An unfinished test will be cancelled.',
  'country.PL': 'Poland', 'country.IT': 'Italy',
  'country.examSummary': '{questions} questions · {minutes} min',
  'country.chooseA11y': 'Prepare for the driving test in {country}',
  'country.change': 'Change exam country',
  'content.loading': 'Updating your question bank…',
  'content.bundled': 'Starter questions are available. Connect to download the full country package.',
  'content.offline': 'Using your saved question bank. The latest update could not be downloaded.',
  'content.retry': 'Try again',
  'content.examIncomplete': 'The available question bank cannot form a complete exam for this category. Download the latest package or choose another category.',
  'storage.loading': 'Loading your saved progress…',
  'storage.failed': 'Your saved data could not be opened. Retry to continue safely; your existing data has not been replaced.',
  'onboarding.languages': 'Choose your learning languages',
  'onboarding.languageHint': 'The question language follows the exam. An optional translation appears underneath as a study aid.',
  'onboarding.start': 'Start learning',
  'onboarding.examDate': 'When is your exam?',
  'onboarding.skipDate': 'I will set the date later',
  'pro.allCountries': 'One RoadReady Pro subscription covers all available countries.',
  'splash.tagline': 'Your driving test. Your country. Your pace.',
} as const;
export const EN = { ...PL_EN, ...IT_EN, ...COMMON_EN };
export type StringKey = keyof typeof EN;
export type Catalogue = Partial<Record<StringKey, string>>;
export const CATALOGUES: Record<string, Catalogue> = { ...PL, ...IT, en: EN };
const COMMON: Record<string, Catalogue> = {
  en: COMMON_EN,
  de: { 'question.true': 'Wahr', 'question.false': 'Falsch', 'country.PL': 'Polen', 'country.IT': 'Italien' },
  fr: { 'question.true': 'Vrai', 'question.false': 'Faux', 'country.PL': 'Pologne', 'country.IT': 'Italie' },
  tr: { 'question.true': 'Doğru', 'question.false': 'Yanlış', 'country.PL': 'Polonya', 'country.IT': 'İtalya' },
  ru: {
    'country.intro': 'Выберите страну сдачи экзамена. Её можно изменить позже — прогресс каждой страны сохранится.',
    'country.switchSafe': 'Прогресс каждой страны сохраняется отдельно. Незавершённый экзамен будет отменён.',
    'country.PL': 'Польша', 'country.IT': 'Италия', 'country.change': 'Изменить страну сдачи',
    'country.examSummary': '{questions} вопросов · {minutes} мин',
    'content.loading': 'Обновляем банк вопросов…', 'content.retry': 'Повторить',
    'content.bundled': 'Доступны стартовые вопросы. Подключитесь к интернету, чтобы загрузить полный пакет страны.',
    'content.offline': 'Используется сохранённый банк вопросов. Последнее обновление загрузить не удалось.',
    'content.examIncomplete': 'Недостаточно вопросов для полного экзамена этой категории. Загрузите обновление или выберите другую категорию.',
    'storage.loading': 'Загружаем сохранённый прогресс…',
    'storage.failed': 'Не удалось открыть сохранённые данные. Повторите попытку: прежние данные не заменены.',
    'onboarding.languages': 'Выберите языки обучения',
    'onboarding.languageHint': 'Язык вопросов соответствует экзамену. Дополнительный перевод показывается под вопросом для обучения.',
    'onboarding.start': 'Начать обучение', 'onboarding.examDate': 'Когда у вас экзамен?',
    'onboarding.skipDate': 'Укажу дату позже',
    'pro.allCountries': 'Одна подписка RoadReady Pro действует для всех доступных стран.',
    'splash.tagline': 'Ваш экзамен. Ваша страна. Ваш темп.',
    'question.true': 'Верно', 'question.false': 'Неверно',
  },
  pl: {
    'country.intro': 'Wybierz kraj, w którym zdajesz egzamin. Możesz go zmienić później bez utraty postępów.',
    'country.switchSafe': 'Postępy każdego kraju zapisujemy osobno. Niedokończony egzamin zostanie anulowany.',
    'country.PL': 'Polska', 'country.IT': 'Włochy', 'country.change': 'Zmień kraj egzaminu',
    'country.examSummary': '{questions} pytań · {minutes} min',
    'content.loading': 'Aktualizujemy bazę pytań…', 'content.retry': 'Spróbuj ponownie',
    'content.bundled': 'Dostępne są pytania startowe. Połącz się, aby pobrać pełny pakiet kraju.',
    'content.offline': 'Korzystasz z zapisanej bazy. Nie udało się pobrać aktualizacji.',
    'storage.loading': 'Wczytujemy zapisane postępy…',
    'storage.failed': 'Nie udało się otworzyć zapisanych danych. Spróbuj ponownie. Twoje dane nie zostały zastąpione.',
    'onboarding.languages': 'Wybierz języki nauki', 'onboarding.start': 'Rozpocznij naukę',
    'onboarding.languageHint': 'Język pytań odpowiada egzaminowi. Opcjonalne tłumaczenie jest pomocą w nauce.',
    'onboarding.examDate': 'Kiedy masz egzamin?', 'onboarding.skipDate': 'Ustawię datę później',
    'pro.allCountries': 'Jedna subskrypcja RoadReady Pro obejmuje wszystkie dostępne kraje.',
    'question.true': 'Prawda', 'question.false': 'Fałsz',
  },
  it: {
    'country.intro': 'Scegli il paese in cui sostieni l’esame. Puoi cambiarlo in seguito senza perdere i progressi.',
    'country.switchSafe': 'I progressi di ogni paese sono salvati separatamente. L’esame in corso verrà annullato.',
    'country.PL': 'Polonia', 'country.IT': 'Italia', 'country.change': 'Cambia paese dell’esame',
    'country.examSummary': '{questions} domande · {minutes} min',
    'content.loading': 'Aggiornamento delle domande…', 'content.retry': 'Riprova',
    'content.bundled': 'Sono disponibili le domande iniziali. Connettiti per scaricare il pacchetto completo.',
    'content.offline': 'Stai usando le domande salvate. Impossibile scaricare l’aggiornamento.',
    'storage.loading': 'Caricamento dei progressi…',
    'storage.failed': 'Impossibile aprire i dati salvati. Riprova: i tuoi dati non sono stati sostituiti.',
    'onboarding.languages': 'Scegli le lingue di studio', 'onboarding.start': 'Inizia a studiare',
    'onboarding.languageHint': 'La lingua delle domande corrisponde all’esame. La traduzione facoltativa è un aiuto allo studio.',
    'onboarding.examDate': 'Quando hai l’esame?', 'onboarding.skipDate': 'Imposterò la data più tardi',
    'pro.allCountries': 'Un abbonamento RoadReady Pro copre tutti i paesi disponibili.',
  },
  uk: {
    'country.intro': 'Оберіть країну складання іспиту. Її можна змінити пізніше без втрати прогресу.',
    'country.switchSafe': 'Прогрес кожної країни зберігається окремо. Незавершений іспит буде скасовано.',
    'country.PL': 'Польща', 'country.IT': 'Італія', 'country.change': 'Змінити країну іспиту',
    'country.examSummary': '{questions} запитань · {minutes} хв',
    'content.loading': 'Оновлюємо банк запитань…', 'content.retry': 'Повторити',
    'storage.loading': 'Завантажуємо збережений прогрес…',
    'onboarding.languages': 'Оберіть мови навчання', 'onboarding.start': 'Почати навчання',
    'onboarding.examDate': 'Коли у вас іспит?', 'onboarding.skipDate': 'Вкажу дату пізніше',
  },
};

/** A foreign country's wording is only reused when the English meaning matches. */
export function catalogueText(locale: string, key: StringKey, country: CountryCode): string {
  const primary: Record<string, Catalogue> = country === 'IT' ? IT : PL;
  const other: Record<string, Catalogue> = country === 'IT' ? PL : IT;
  const primaryEnglish: Catalogue = country === 'IT' ? IT_EN : PL_EN;
  const sameMeaning = (PL_EN as Catalogue)[key] === (IT_EN as Catalogue)[key];
  return COMMON[locale]?.[key] ?? primary[locale]?.[key]
    ?? (sameMeaning ? other[locale]?.[key] : undefined)
    ?? COMMON_EN[key as keyof typeof COMMON_EN] ?? primaryEnglish[key] ?? EN[key];
}

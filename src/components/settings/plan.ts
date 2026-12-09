import type { Translate } from '@/features/i18n/translate';
import type { Plan, SubscriptionState } from '@/store/SubscriptionProvider';

/**
 * Everything below takes the translator rather than reading one.
 *
 * This is a plain module, not a component, so it cannot call useT() — and the
 * English constants that used to live here leaked into Settings in every
 * language. Passing `tr` in keeps the strings in the catalogue where the other
 * seven languages can reach them.
 */

/** "per month" / "per year". */
export function planPeriod(plan: Plan, tr: Translate): string {
  return tr(plan === 'monthly' ? 'sub.perMonth' : 'sub.perYear');
}

/** "Monthly" / "Yearly". */
export function planName(plan: Plan, tr: Translate): string {
  return tr(plan === 'monthly' ? 'sub.planMonthly' : 'sub.planYearly');
}

/** "Pro Monthly · 24,99 zł", "Free trial", "Free" — the Current plan row value. */
export function planLabel(state: SubscriptionState, tr: Translate, prices: Partial<Record<Plan, string>> = {}): string {
  switch (state.status) {
    case 'trial':
      return tr('sub.statusTrial');
    case 'active':
      // Bare "Pro" is the product name, the same word in all seven catalogues,
      // so it is the one string here that stays a literal.
      return state.plan
        ? prices[state.plan]
          ? tr('sub.statusActive', { plan: planName(state.plan, tr), price: prices[state.plan]! })
          : `Pro ${planName(state.plan, tr)}`
        : 'Pro';
    case 'expired':
      return tr('sub.statusExpired');
    default:
      return tr('sub.statusFree');
  }
}

/**
 * The locale is required rather than defaulted.
 *
 * It used to default to 'en-GB', which meant any caller that forgot it printed
 * British dates into a Ukrainian or Turkish screen and nothing complained.
 * Every caller has `useDateLocale()` to hand.
 */
export function formatDate(iso: string | null, locale: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

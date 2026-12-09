import { useRouter } from 'expo-router';
import { mockSession } from '@/features/practice/mockSession';
import { useSettings } from '@/store/SettingsProvider';
import type { CountryCode } from '@/types/country';

/** The only UI entry point that changes the active study context. */
export function useSelectCountry() {
  const router = useRouter();
  const { update, countryCode, onboarded } = useSettings();
  return (code: CountryCode) => {
    if (code !== countryCode) mockSession.reset();
    update({ countryCode: code, countryChosen: true });
    // A replace removes the old study screen; the keyed country providers also
    // discard screen-local question queues instead of reusing them in Italy.
    router.dismissAll();
    router.replace(onboarded ? '/' : '/choose-licence');
  };
}

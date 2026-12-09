import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { CountryChoices } from '@/components/country/CountryChoices';
import { NavBar } from '@/components/settings/NavBar';
import { Button, Screen, ScreenScroll, Txt } from '@/components/ui/primitives';
import { useSelectCountry } from '@/features/country/useSelectCountry';
import { useT } from '@/features/i18n/useT';
import { useSettings } from '@/store/SettingsProvider';
import { useTheme } from '@/theme/ThemeProvider';
import type { CountryCode } from '@/types/country';

export default function CountryModal() {
  const { countryCode } = useSettings();
  const tr = useT();
  const t = useTheme();
  const router = useRouter();
  const select = useSelectCountry();
  const [pending, setPending] = React.useState<CountryCode | null>(null);
  const confirm = (code: CountryCode) => {
    if (code === countryCode) { router.back(); return; }
    setPending(code);
  };
  return <Screen edges={['top', 'bottom']}>
    <NavBar title={tr('country.navTitle')} action="close" />
    <ScreenScroll contentContainerStyle={{ padding: 24, gap: 22 }}>
      <Txt size={26} weight="800">{tr('country.heading')}</Txt>
      <Txt size={14} lineHeight={21} color={t.colors.textSecondary}>{tr('country.intro')}</Txt>
      <CountryChoices selected={countryCode} onSelect={confirm} />
      {pending ? <View accessibilityLiveRegion="polite" style={{ padding: 18, gap: 14,
        borderRadius: t.radius.lg, backgroundColor: t.colors.sage50 }}>
        <Txt size={18} weight="700">{tr('country.switchTitle', { country: tr(`country.${pending}`) })}</Txt>
        <Txt size={14} lineHeight={21}>{tr('country.switchSafe')}</Txt>
        <Button label={tr('common.continue')} onPress={() => select(pending)} />
        <Button label={tr('common.cancel')} variant="secondary" onPress={() => setPending(null)} />
      </View> : null}
    </ScreenScroll>
  </Screen>;
}

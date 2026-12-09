import React from 'react';
import { View } from 'react-native';
import { CountryChoices } from '@/components/country/CountryChoices';
import { Screen, ScreenScroll, Txt } from '@/components/ui/primitives';
import { useSelectCountry } from '@/features/country/useSelectCountry';
import { useT } from '@/features/i18n/useT';
import { useTheme } from '@/theme/ThemeProvider';

export default function ChooseCountryScreen() {
  const tr = useT();
  const t = useTheme();
  const select = useSelectCountry();
  return <Screen edges={['top', 'bottom']}><ScreenScroll contentContainerStyle={{ padding: 24, gap: 28 }}>
    <View style={{ gap: 12, paddingTop: 20 }}>
      <Txt size={14} weight="800" color={t.colors.accent}>RoadReady</Txt>
      <Txt size={30} weight="800">{tr('country.heading')}</Txt>
      <Txt size={15} lineHeight={22} color={t.colors.textSecondary}>{tr('country.intro')}</Txt>
    </View>
    <CountryChoices onSelect={select} />
  </ScreenScroll></Screen>;
}

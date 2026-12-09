import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/primitives';
import { COUNTRIES } from '@/data/countryRegistry';
import { remoteContentStore } from '@/data/remoteContent';
import { useT } from '@/features/i18n/useT';
import { useTheme } from '@/theme/ThemeProvider';
import { isCountryCode, type CountryCode } from '@/types/country';

export function CountryChoices({ selected, onSelect }: { selected?: CountryCode; onSelect: (code: CountryCode) => void }) {
  const t = useTheme();
  const tr = useT();
  React.useSyncExternalStore(remoteContentStore.subscribe, remoteContentStore.getVersion);
  return <View style={{ gap: 14 }}>{COUNTRIES.map((seed) => {
    if (!isCountryCode(seed.code)) return null;
    const code = seed.code;
    const country = remoteContentStore.getSnapshot(code).payload.country;
    const active = code === selected;
    return <Pressable key={code} accessibilityRole="button"
      accessibilityLabel={tr('country.chooseA11y', { country: tr(`country.${code}`) })}
      accessibilityState={{ selected: active }} onPress={() => onSelect(code)}
      style={({ pressed }) => ({ padding: 20, minHeight: 120, gap: 12, borderRadius: t.radius.lg,
        borderWidth: active ? 2 : StyleSheet.hairlineWidth * 2,
        borderColor: active ? t.colors.accent : t.colors.border,
        backgroundColor: active ? t.colors.sage50 : t.colors.surface, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt size={34}>{country.flagEmoji}</Txt>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size={21} weight="800">{tr(`country.${code}`)}</Txt>
          <Txt size={13} color={t.colors.textSecondary}>{tr('country.examSummary', {
            questions: country.mockTest.questionCount, minutes: country.mockTest.timeLimitMinutes })}</Txt>
        </View>
        <Icon name={active ? 'circle-check' : 'chevron-right'} size={22} color={active ? t.colors.accent : t.colors.textMuted} />
      </View>
    </Pressable>;
  })}</View>;
}

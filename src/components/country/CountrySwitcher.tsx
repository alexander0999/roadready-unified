import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/primitives';
import { countryProfile } from '@/data/countryRegistry';
import { useT } from '@/features/i18n/useT';
import { useSettings } from '@/store/SettingsProvider';
import { useTheme } from '@/theme/ThemeProvider';

export function CountrySwitcher() {
  const { countryCode, licenceCategory } = useSettings();
  const router = useRouter();
  const t = useTheme();
  const tr = useT();
  return <Pressable accessibilityRole="button" accessibilityLabel={tr('country.change')}
    onPress={() => router.push('/(modals)/change-country')}
    style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8,
      alignSelf: 'flex-start', paddingHorizontal: 12, borderRadius: t.radius.md,
      backgroundColor: t.colors.sage50 }}>
    <Txt size={18}>{countryProfile(countryCode).seed.country.flagEmoji}</Txt>
    <Txt size={14} weight="700">{tr(`country.${countryCode}`)} · {licenceCategory}</Txt>
    <Icon name="chevron-down" size={16} color={t.colors.textSecondary} />
  </Pressable>;
}

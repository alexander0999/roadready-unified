import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Button, Screen, ScreenScroll, Txt } from '@/components/ui/primitives';
import { NavBar } from '@/components/settings/NavBar';
import { examLocales, studyLocales } from '@/features/i18n/locales';
import { useT } from '@/features/i18n/useT';
import { useSettings } from '@/store/SettingsProvider';
import { useTheme } from '@/theme/ThemeProvider';

export default function ChooseLanguagesScreen() {
  const { countryCode, questionLocale, localeCode, update } = useSettings();
  const tr = useT();
  const t = useTheme();
  const router = useRouter();
  const choice = (id: string, label: string, selected: boolean, onPress: () => void) =>
    <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={{ minHeight: 48, padding: 14, borderRadius: t.radius.md, borderWidth: selected ? 2 : 1,
        borderColor: selected ? t.colors.accent : t.colors.border, backgroundColor: t.colors.surface }}>
      <Txt weight={selected ? '800' : '500'}>{label}</Txt>
    </Pressable>;
  return <Screen edges={['top', 'bottom']}><NavBar title={tr('settings.section.language')} onAction={() => router.replace('/choose-licence')} /><ScreenScroll contentContainerStyle={{ padding: 24, gap: 20 }}>
    <Txt size={27} weight="800">{tr('onboarding.languages')}</Txt>
    <Txt size={14} lineHeight={21} color={t.colors.textSecondary}>{tr('onboarding.languageHint')}</Txt>
    <Pressable accessibilityRole="button" onPress={() => router.push('/(modals)/change-ui-language')}
      style={{ minHeight: 44, justifyContent: 'center' }}><Txt color={t.colors.accent}>{tr('settings.row.interfaceLanguage')}</Txt></Pressable>
    <View style={{ gap: 10 }}><Txt weight="700">{tr('settings.row.questionLanguage')}</Txt>
      {examLocales(countryCode).map((l) => choice(l.code, `${l.flagEmoji} ${l.nameNative}`,
        l.code === questionLocale, () => update({ questionLocale: l.code })))}
    </View>
    <View style={{ gap: 10 }}><Txt weight="700">{tr('settings.row.translation')}</Txt>
      {choice('none', tr('transLang.none'), localeCode === null, () => update({ localeCode: null }))}
      {studyLocales(countryCode).map((l) => choice(l.code, `${l.flagEmoji} ${l.nameNative}`,
        l.code === localeCode, () => update({ localeCode: l.code })))}
    </View>
    <Button label={tr('common.continue')} onPress={() => router.replace('/choose-goal')} />
  </ScreenScroll></Screen>;
}

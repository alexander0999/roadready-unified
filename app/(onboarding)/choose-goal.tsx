import { useRouter } from 'expo-router';
import React from 'react';
import { ExamCalendar } from '@/components/shared/ExamCalendar';
import { NavBar } from '@/components/settings/NavBar';
import { Button, Screen, ScreenScroll, Txt } from '@/components/ui/primitives';
import { BILLING_CONFIGURED } from '@/constants/billing';
import { PAYWALL_ENABLED } from '@/constants/flags';
import { useT } from '@/features/i18n/useT';
import { useSettings } from '@/store/SettingsProvider';

export default function ChooseGoalScreen() {
  const { examDate, update } = useSettings();
  const [selected, setSelected] = React.useState(examDate);
  const tr = useT();
  const router = useRouter();
  const finish = (date: string | null) => {
    update({ examDate: date, onboarded: true, studySetupComplete: true });
    router.replace(PAYWALL_ENABLED && BILLING_CONFIGURED ? '/paywall' : '/(tabs)');
  };
  return <Screen edges={['top', 'bottom']}><NavBar title={tr('settings.section.examDate')} onAction={() => router.replace('/choose-languages')} /><ScreenScroll contentContainerStyle={{ padding: 24, gap: 22 }}>
    <Txt size={27} weight="800">{tr('onboarding.examDate')}</Txt>
    <ExamCalendar selected={selected} onSelect={setSelected} />
    <Button label={tr('onboarding.start')} disabled={!selected} onPress={() => finish(selected)} />
    <Button label={tr('onboarding.skipDate')} onPress={() => finish(null)} variant="secondary" />
  </ScreenScroll></Screen>;
}

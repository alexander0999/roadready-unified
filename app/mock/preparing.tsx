import { useSettings } from '@/store/SettingsProvider';
import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { RoadLoader } from '@/components/practice/RoadLoader';
import { Button, ProgressBar, Screen, Txt } from '@/components/ui/primitives';
import { EVENTS, track } from '@/features/analytics/analytics';
import { preloadQuestionMedia, type PreloadProgress } from '@/features/media/mediaCache';
import { mockSession } from '@/features/practice/mockSession';
import { useContent } from '@/store/ContentProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/features/i18n/useT';

/** Even when everything is already on disk the screen holds for this long — a flash of a loader is worse than a short one. */
const MIN_VISIBLE_MS = 1200;

/**
 * Between "Start" on the setup screen and the first question: draws the paper,
 * downloads every picture and clip in it, and only then starts the session.
 *
 * The exam clock and the per-question timer start in mockSession.start(), so
 * that call has to wait until the media is local — otherwise a 4 MB clip
 * would load while the 20-second reading window is already running, which is
 * exactly the failure the real exam never has. A file that fails to download
 * does not block the start: the question streams it when reached, as before.
 */
export default function MockPreparingScreen() {
  const t = useTheme();
  const { countryCode } = useSettings();
  const tr = useT();
  const router = useRouter();
  const { country, mockQuestions } = useContent();
  const [progress, setProgress] = React.useState<PreloadProgress>({ total: 0, done: 0, failed: 0 });
  // Drawn once, on mount. Kept in a ref so a re-render (every progress tick)
  // does not shuffle a new paper.
  const [paper] = React.useState(() => ({ questions: mockQuestions(), countryCode,
    config: JSON.parse(JSON.stringify(country.mockTest)) as typeof country.mockTest }));
  React.useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!paper.questions.length) { router.replace('/mock/setup'); return; }
    const startedAt = Date.now();
    void preloadQuestionMedia(paper.questions, setProgress).then((result) => {
      if (cancelled) return;
      timer = setTimeout(() => {
        if (cancelled) return;
        mockSession.start(paper.questions, paper.config, paper.countryCode);
        track(EVENTS.mockTestStarted, { time_limit_minutes: paper.config.timeLimitMinutes,
          media_preloaded: result.total - result.failed, media_failed: result.failed });
        router.replace('/mock/run');
      }, Math.max(0, MIN_VISIBLE_MS - (Date.now() - startedAt)));
    });
    return () => { cancelled = true; clearTimeout(timer); };
  }, [paper, router]);

  const ratio = progress.total ? progress.done / progress.total : 1;
  const status =
    progress.total === 0
      ? tr('mock.mediaReady')
      : tr('mock.mediaLoading', {
          done: Math.min(progress.done, progress.total),
          total: progress.total,
        });

  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 28 }}>
        <RoadLoader />

        <View style={{ alignItems: 'center', gap: 8 }}>
          <Txt size={22} weight="700" align="center">
            {tr('mock.preparing')}
          </Txt>
          <Txt size={14} color={t.colors.textSecondary} align="center" lineHeight={20}>
            {tr('mock.prepareNote')}
          </Txt>
        </View>

        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          <ProgressBar value={ratio} fillColor={t.colors.accent} trackColor={t.isDark ? t.colors.sage200 : undefined} />
          <Txt size={12} color={t.colors.textMuted} align="center" numeric>
            {status}
          </Txt>
        </View>

        <Button
          label={tr('common.cancel')}
          variant="ghost"
          fullWidth={false}
          onPress={() => {
            router.back();
          }}
        />
      </View>
    </Screen>
  );
}

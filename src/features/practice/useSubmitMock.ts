import { useRouter } from 'expo-router';
import React from 'react';

import { useSettings } from '@/store/SettingsProvider';
import { useProgress } from '@/store/ProgressProvider';
import { mockSession, pointsServed, requiredToPass, scoreMockSession } from './mockSession';
import { EVENTS, track } from '@/features/analytics/analytics';

/**
 * Scores the current mock attempt, files it, and moves to the results screen.
 *
 * Shared by the Submit button and by the timeout auto-submit; `claimSubmit()`
 * makes sure the two cannot both land.
 */
export function useSubmitMock(): () => void {
  const router = useRouter();
  const progress = useProgress();
  const { countryCode } = useSettings();

  return React.useCallback(() => {
    const state = mockSession.getState();
    if (!state.questions.length || !state.config || state.countryCode !== countryCode || !progress.ready) return;
    if (!mockSession.claimSubmit()) return;

    // Points, not question count: the bar scales with what was actually on
    // offer, and in Poland a question can be worth up to three.
    const attempt = scoreMockSession(
      state,
      requiredToPass(state.config, pointsServed(state.questions)),
    );

    // Answered questions feed the spaced-review system; skipped ones do not —
    // a blank is a missing answer, not a demonstrated misunderstanding.
    // recordAnswer can itself unlock an achievement mid-scoring (e.g. this
    // mock's answers push totalXp past 500) — collected here since
    // recordMockAttempt's own check below only sees state as it stands
    // *after* every recordAnswer call, so it won't repeat these, but nothing
    // else surfaces them either.
    const answerAchievements: string[] = [];
    for (const question of state.questions) {
      const chosen = state.answers[question.id];
      if (chosen) {
        const { newAchievements } = progress.recordAnswer(question.id, chosen === question.correctOptionId);
        if (newAchievements.length) answerAchievements.push(...newAchievements);
      }
    }

    const { newAchievements: mockAchievements } = progress.recordMockAttempt(attempt);
    track(EVENTS.mockTestFinished, { score: attempt.score, total: attempt.total, passed: attempt.passed });
    const allNewAchievements = [...new Set([...answerAchievements, ...mockAchievements])];
    router.replace({
      pathname: '/mock/results',
      params: allNewAchievements.length ? { achievement: allNewAchievements.join(',') } : {},
    });
  }, [countryCode, progress, router]);
}

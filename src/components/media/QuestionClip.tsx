import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/primitives';
import { useMediaUri } from '@/features/media/useMediaPack';
import { useT } from '@/features/i18n/useT';
import { useTheme } from '@/theme/ThemeProvider';
import type { MediaAsset } from '@/types/content';
import { aspectOf, LoadingFrame, useFrameStyle } from './frames';
const TICK = 0.25;

function clipLength(durationMs?: number | null): string | null {
  if (!durationMs) return null;
  const total = Math.round(durationMs / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function QuestionClip({ media }: { media: MediaAsset }) {
  const t = useTheme();
  const tr = useT();
  const frame = useFrameStyle();
  const uri = useMediaUri(media);
  // Hazard clips are watched once and scored on when the learner taps, so
  // looping would make the exercise meaningless.
  // useVideoPlayer recreates the player when its source changes, so a null
  // source while the clip downloads and the local file afterwards is fine.
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    // Off by default, and the progress line has nothing to move on without it.
    p.timeUpdateEventInterval = TICK;
    // Every clip in the ministry's archive is silent, and muted playback is
    // also the only kind iOS and the browsers will start on their own.
    p.muted = true;
    // At WORD the clip runs by itself while the candidate reads. A frozen
    // first frame here is usually a street with nothing in it yet — which is
    // exactly what makes an illustrated question look like the wrong picture.
    p.play();
  });

  // Where the line under the clip has got to, 0..1. A shared value rather
  // than state: the position arrives four times a second and this way it
  // never costs a React render.
  const progress = useSharedValue(0);
  const seconds = (media.durationMs ?? 0) / 1000;

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    const next = seconds > 0 ? Math.min(1, currentTime / seconds) : 0;
    // Forwards it eases across the gap between ticks, so the line moves
    // evenly instead of stepping; a replay jumps back at once, because
    // watching the line crawl backwards reads as a bug.
    progress.value =
      next < progress.value
        ? next
        : withTiming(next, { duration: TICK * 1000, easing: Easing.linear });
  });

  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));


  if (!uri) return <LoadingFrame media={media} />;

  const length = clipLength(media.durationMs);

  return (
    <View style={frame}>
      <VideoView
        player={player}
        style={{ width: '100%', aspectRatio: aspectOf(media) }}
        contentFit="contain"
        // Own controls rather than the native ones: those hide themselves
        // after a second, leaving a clip indistinguishable from a photo, and
        // there is nothing to scrub through in ten seconds anyway.
        nativeControls={false}
        accessibilityLabel={tr('media.clip')}
      />

      {/* The whole frame replays — the one thing anyone wants from a clip
          they have just watched, and a bigger target than any button. */}
      <Pressable
        onPress={() => player.replay()}
        accessibilityRole="button"
        accessibilityLabel={tr('media.replay')}
        style={StyleSheet.absoluteFill}
      />

      {/* The line the clip is running along. Bottom edge of the frame, full
          width, so "it is playing" is legible without looking for a badge. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          backgroundColor: t.colors.overlayOnDarkBorder,
        }}
      >
        <Animated.View
          style={[{ height: 3, backgroundColor: t.colors.accent }, progressStyle]}
        />
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 8,
          bottom: 11,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 4,
          paddingHorizontal: 8,
          borderRadius: 12,
          // Literal, not a token: it sits on the video, which is dark in both
          // themes — same reason t.colors.onBlue exists.
          backgroundColor: t.colors.overlayOnDark,
        }}
      >
        <Icon name="rotate-ccw" size={12} color={t.colors.onBlue} />
        <Txt size={11} weight="600" color={t.colors.onBlue} numeric>
          {length ?? tr('media.replay')}
        </Txt>
      </View>
    </View>
  );
}

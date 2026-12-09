import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useT } from '@/features/i18n/useT';
import { useTheme } from '@/theme/ThemeProvider';
import type { MediaAsset } from '@/types/content';
export function aspectOf(media: MediaAsset): number {
  return media.width && media.height ? media.width / media.height : 16 / 9;
}

export function useFrameStyle() {
  const t = useTheme();
  return {
    borderRadius: t.radius.md,
    overflow: 'hidden',
    backgroundColor: t.colors.sage100,
  } as const;
}

/**
 * The frame at its final size while the file downloads, so the question text
 * below does not jump down when the picture arrives. A spinner rather than a
 * blank: on mobile data a clip takes a second or two, and a blank frame for
 * that long reads as broken.
 */
export function LoadingFrame({ media }: { media: MediaAsset }) {
  const t = useTheme();
  const tr = useT();
  const frame = useFrameStyle();
  return (
    <View
      accessible
      accessibilityLabel={tr('a11y.loading')}
      style={[frame, { width: '100%', aspectRatio: aspectOf(media), alignItems: 'center', justifyContent: 'center' }]}
    >
      <ActivityIndicator color={t.colors.accent} />
    </View>
  );
}

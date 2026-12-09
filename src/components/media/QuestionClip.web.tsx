import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Txt } from '@/components/ui/primitives';
import { useMediaUri } from '@/features/media/useMediaPack';
import { useT } from '@/features/i18n/useT';
import { useTheme } from '@/theme/ThemeProvider';
import type { MediaAsset } from '@/types/content';
import { aspectOf, LoadingFrame, useFrameStyle } from './frames';

/** DOM autoplay has no dangling play promise when a country/question unmounts. */
export function QuestionClip({ media }: { media: MediaAsset }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = React.useState(0);
  const uri = useMediaUri(media);
  const t = useTheme();
  const tr = useT();
  const frame = useFrameStyle();
  if (!uri) return <LoadingFrame media={media} />;
  const replay = () => {
    const video = ref.current;
    if (!video) return;
    video.currentTime = 0;
    // AbortError/NotAllowedError are normal if navigation or browser policy
    // interrupts playback. The replay button remains available for another try.
    void video.play().catch(() => {});
  };
  return <View style={frame}>
    <video ref={ref} src={uri} autoPlay muted playsInline aria-label={tr('media.clip')}
      style={{ width: '100%', aspectRatio: aspectOf(media), display: 'block', objectFit: 'contain' }}
      onTimeUpdate={(event) => {
        const video = event.currentTarget;
        setProgress(video.duration > 0 ? Math.min(1, video.currentTime / video.duration) : 0);
      }} />
    <Pressable accessibilityRole="button" accessibilityLabel={tr('media.replay')} onPress={replay}
      style={{ position: 'absolute', left: 8, bottom: 10, flexDirection: 'row', gap: 6, minHeight: 44,
        alignItems: 'center', paddingHorizontal: 12, borderRadius: t.radius.md, backgroundColor: t.colors.overlayOnDark }}>
      <Icon name="rotate-ccw" size={14} color={t.colors.onBlue} />
      <Txt size={12} color={t.colors.onBlue}>{tr('media.replay')}</Txt>
    </Pressable>
    <View style={{ height: 3, backgroundColor: t.colors.sage100 }}>
      <View style={{ height: 3, width: `${progress * 100}%`, backgroundColor: t.colors.accent }} />
    </View>
  </View>;
}

import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Txt } from '@/components/ui/primitives';
import { useT } from '@/features/i18n/useT';
import { useContent } from '@/store/ContentProvider';
import { useTheme } from '@/theme/ThemeProvider';

export function ContentStatus() {
  const { contentLoading, contentFailed, contentSource, refreshContent } = useContent();
  const tr = useT();
  const t = useTheme();
  if (!contentLoading && !contentFailed && contentSource !== 'bundled') return null;
  const key = contentLoading ? 'content.loading' : contentSource === 'bundled' ? 'content.bundled' : 'content.offline';
  return <View accessibilityLiveRegion="polite" style={{ gap: 8, padding: 14, borderRadius: t.radius.md,
    backgroundColor: t.colors.sage50 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {contentLoading ? <ActivityIndicator color={t.colors.accent} /> : null}
      <Txt size={13} color={t.colors.textSecondary} style={{ flex: 1 }}>{tr(key)}</Txt>
    </View>
    {!contentLoading ? <Pressable accessibilityRole="button" onPress={refreshContent}
      style={{ minHeight: 44, justifyContent: 'center' }}>
      <Txt size={14} weight="700" color={t.colors.accent}>{tr('content.retry')}</Txt>
    </Pressable> : null}
  </View>;
}

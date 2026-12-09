import { useEffect, useSyncExternalStore } from 'react';
import { initRemoteContent, remoteContentStore } from '@/data/remoteContent';
import { useSettings } from '@/store/SettingsProvider';
export function useCountryBundle() {
  const { countryCode, ready } = useSettings();
  const snapshot = useSyncExternalStore(remoteContentStore.subscribe, () => remoteContentStore.getSnapshot(countryCode));
  useEffect(() => { if (ready) void initRemoteContent(countryCode); }, [countryCode, ready]);
  return snapshot;
}

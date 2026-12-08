import { Redirect } from 'expo-router';

import { ReelsScreen } from '@/features/reels/screens/ReelsScreen';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';

export default function ReelsRoute() {
  // First launch lands on the intro; finishing it (or skipping) writes the flag.
  if (!kv.getBoolean(StorageKeys.hasSeenIntro)) {
    return <Redirect href="/(app)/onboarding" />;
  }

  // Every profile needs a claimed username before the feed is useful.
  if (!kv.getBoolean(StorageKeys.usernameChosen)) {
    return <Redirect href="/(app)/username" />;
  }

  return <ReelsScreen />;
}

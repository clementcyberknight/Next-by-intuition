import { Stack } from 'expo-router';

import { palette } from '@/design/foundations/colors';

export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.black },
        animation: 'slide_from_right',
      }}
    />
  );
}

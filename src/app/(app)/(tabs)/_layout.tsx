import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import {
  AppTabButton,
  TabBarShell,
  TabIcons,
} from '@/design/components/AppTabBar';

export const unstable_settings = {
  anchor: 'index',
};

export default function TabsLayout() {
  return (
    <Tabs style={styles.tabs}>
      <TabSlot />

      <TabList asChild>
        <TabBarShell>
          <TabTrigger name="index" href="/" asChild>
            <AppTabButton
              label="Reels"
              icon={TabIcons.reels}
              activeIcon={TabIcons.reelsActive}
            />
          </TabTrigger>
          <TabTrigger name="wallet" href="/wallet" asChild>
            <AppTabButton
              label="Wallet"
              icon={TabIcons.wallet}
              activeIcon={TabIcons.walletActive}
            />
          </TabTrigger>
          <TabTrigger name="predict" href="/predict" asChild>
            <AppTabButton
              label="Predict"
              icon={TabIcons.predict}
              activeIcon={TabIcons.predictActive}
            />
          </TabTrigger>
          <TabTrigger name="leaderboard" href="/leaderboard" asChild>
            <AppTabButton
              label="Ranks"
              icon={TabIcons.leaderboard}
              activeIcon={TabIcons.leaderboardActive}
            />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <AppTabButton
              label="Profile"
              icon={TabIcons.profile}
              profileAvatar
            />
          </TabTrigger>
        </TabBarShell>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
  },
});

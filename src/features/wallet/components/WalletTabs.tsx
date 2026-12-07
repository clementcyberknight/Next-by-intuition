import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

export type WalletTab = 'Positions' | 'Tokens';

const TABS: { id: WalletTab; label: string; width: number }[] = [
  { id: 'Positions', label: 'Positions', width: 64 },
  { id: 'Tokens', label: 'Tokens', width: 52 },
];
const GAP = 16;
const TRACK_WIDTH = TABS[0].width + GAP + TABS[1].width;

export function WalletTabs({
  active,
  onChange,
}: {
  active: WalletTab;
  onChange: (tab: WalletTab) => void;
}) {
  const [progress] = useState(() => new Animated.Value(active === 'Tokens' ? 1 : 0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: active === 'Tokens' ? 1 : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [active, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TABS[0].width + GAP],
  });
  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [TABS[0].width, TABS[1].width],
  });

  return (
    <View style={styles.container}>
      <View style={styles.tabsRow}>
        {TABS.map((tab) => {
          const selected = active === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(tab.id)}
              style={styles.tabItem}
            >
              <AppText style={[styles.tabLabel, !selected && styles.inactiveLabel]}>
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.indicatorTrack}>
        <Animated.View
          style={[styles.indicator, { width, transform: [{ translateX }] }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 22,
    marginBottom: 14,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
  },
  tabItem: {
    paddingVertical: 4,
  },
  tabLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 15,
    lineHeight: 18,
    color: palette.white,
  },
  inactiveLabel: {
    opacity: 0.4,
  },
  indicatorTrack: {
    marginTop: 4,
    height: 2,
    width: TRACK_WIDTH,
  },
  indicator: {
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.primary,
  },
});

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Plus, Search } from 'iconoir-react-native';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type ReelsHeaderProps = {
  tab: 'Reels' | 'Friends';
  onChangeTab: (tab: 'Reels' | 'Friends') => void;
  onOpenSearch: () => void;
};

export function ReelsHeader({ tab, onChangeTab, onOpenSearch }: ReelsHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleCreatePress = useCallback(() => {
    router.push('/(app)/create' as never);
  }, [router]);

  return (
    <View style={[styles.host, { paddingTop: insets.top + 2 }]} pointerEvents="box-none">
      <LinearGradient
        colors={['rgba(0,0,0,0.82)', 'rgba(0,0,0,0)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.bar}>
        <View style={styles.leftSpacer} />

        <View style={styles.center}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'Reels' }}
            onPress={() => onChangeTab('Reels')}
            style={styles.tab}
          >
            <AppText style={[styles.tabText, tab === 'Reels' && styles.activeTab]}>
              Reels
            </AppText>
            {tab === 'Reels' ? <View style={styles.indicator} /> : null}
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'Friends' }}
            onPress={() => onChangeTab('Friends')}
            style={styles.tab}
          >
            <AppText style={[styles.tabText, tab === 'Friends' && styles.activeTab]}>
              Friends
            </AppText>
            {tab === 'Friends' ? <View style={styles.indicator} /> : null}
          </Pressable>
        </View>

        <View style={styles.right}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search reels"
            onPress={onOpenSearch}
            style={styles.iconButton}
          >
            <Search width={23} height={23} color={palette.white} strokeWidth={1.8} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create a reel"
            onPress={handleCreatePress}
            style={styles.createButton}
          >
            <Plus width={22} height={22} color={palette.white} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingBottom: 18,
  },
  bar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  leftSpacer: {
    width: 78,
  },
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    gap: 5,
  },
  tabText: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.3,
    color: 'rgba(255,255,255,0.52)',
  },
  activeTab: {
    color: palette.white,
    fontFamily: Fonts.semibold,
  },
  indicator: {
    width: 15,
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.white,
  },
  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

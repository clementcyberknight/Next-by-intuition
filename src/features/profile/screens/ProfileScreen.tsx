import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Calendar, PlaySolid, ShareIos } from 'iconoir-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { ProfileTabs } from '@/features/profile/components/ProfileTabs';
import { AvatarImages, ReelImages } from '@/shared/data/images';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatUsd } from '@/shared/utils/format';

type ProfileTab = 'Videos' | 'Liked' | 'Saved';

type VideoTile = {
  id: string;
  thumbnail: ImageSource;
  views: string;
};

const PROFILE_TABS: ProfileTab[] = ['Videos', 'Liked', 'Saved'];

const VIDEOS_BY_TAB: Record<ProfileTab, VideoTile[]> = {
  Videos: [
    { id: 'v1', thumbnail: ReelImages.city, views: '14.2K' },
    { id: 'v2', thumbnail: ReelImages.night, views: '9.8K' },
    { id: 'v3', thumbnail: ReelImages.desk, views: '6.4K' },
    { id: 'v4', thumbnail: ReelImages.horse, views: '22.1K' },
    { id: 'v5', thumbnail: ReelImages.woman, views: '4.7K' },
    { id: 'v6', thumbnail: ReelImages.city, views: '3.1K' },
  ],
  Liked: [
    { id: 'l1', thumbnail: ReelImages.horse, views: '6.4K' },
    { id: 'l2', thumbnail: ReelImages.desk, views: '12.4K' },
    { id: 'l3', thumbnail: ReelImages.woman, views: '22.9K' },
    { id: 'l4', thumbnail: ReelImages.night, views: '7.8K' },
  ],
  Saved: [
    { id: 's1', thumbnail: ReelImages.desk, views: '12.4K' },
    { id: 's2', thumbnail: ReelImages.city, views: '3.8K' },
    { id: 's3', thumbnail: ReelImages.horse, views: '6.4K' },
  ],
};

export function ProfileScreen() {
  const router = useRouter();
  const { summary, refreshSolBalance } = useWallet();
  const { width } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<ProfileTab>('Videos');
  const { refreshing, onRefresh } = usePullToRefresh(refreshSolBalance);

  // Swapping tabs swaps the grid; the old grid is replaced instantly, so a short
  // fade + tiny directional slide reads as one continuous motion.
  const gridOpacity = useSharedValue(1);
  const gridShift = useSharedValue(0);
  const previousTab = useRef(PROFILE_TABS.indexOf(activeTab));

  useEffect(() => {
    const nextIndex = PROFILE_TABS.indexOf(activeTab);
    const direction = nextIndex >= previousTab.current ? 1 : -1;
    previousTab.current = nextIndex;

    gridOpacity.value = 0;
    gridShift.value = 16 * direction;
    gridOpacity.value = withTiming(1, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
    gridShift.value = withTiming(0, {
      duration: 300,
      easing: Easing.out(Easing.cubic),
    });
  }, [activeTab, gridOpacity, gridShift]);

  const gridStyle = useAnimatedStyle(() => ({
    opacity: gridOpacity.value,
    transform: [{ translateX: gridShift.value }],
  }));

  const pnlUsd =
    summary.totalReturnPercent === -100
      ? 0
      : summary.totalValue * (summary.totalReturnPercent / (100 + summary.totalReturnPercent));

  const tileWidth = Math.floor((width - 4) / 3);
  const tileHeight = Math.round(tileWidth * 1.42);
  const videos = VIDEOS_BY_TAB[activeTab];

  const handleShare = () => {
    void Share.share({
      message: 'Follow @nova on Next.',
    });
  };

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.primary}
            colors={[palette.primary]}
            progressBackgroundColor={palette.surface}
          />
        }
      >
        {/* Top-right actions: Manage pill + Share icon */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Manage account"
            onPress={() => router.push('/(app)/manage' as never)}
            style={({ pressed }) => [styles.managePill, pressed && styles.pressed]}
          >
            <AppText style={styles.manageText}>Manage</AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share profile"
            onPress={handleShare}
            style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
          >
            <ShareIos width={18} height={18} color={palette.white} strokeWidth={2} />
          </Pressable>
        </View>

        {/* Identity block */}
        <View style={styles.profileBlock}>
          <Image source={AvatarImages.you} style={styles.avatar} contentFit="cover" />

          <AppText style={styles.handle}>@nova</AppText>

          <View style={styles.statsRow}>
            <View style={styles.statPair}>
              <AppText style={styles.statNumber}>1.2K</AppText>
              <AppText style={styles.statLabel}>Followers</AppText>
            </View>
            <View style={styles.statPair}>
              <AppText style={styles.statNumber}>
                {formatUsd(summary.totalValue, { compact: true })}
              </AppText>
              <AppText style={styles.statLabel}>Vol</AppText>
            </View>
            <View style={styles.statPair}>
              <AppText
                style={[
                  styles.statNumber,
                  { color: pnlUsd >= 0 ? '#27C840' : '#FF4B4B' },
                ]}
              >
                {pnlUsd >= 0 ? '+' : '-'}
                {formatUsd(Math.abs(pnlUsd), { compact: true })}
              </AppText>
              <AppText style={styles.statLabel}>PnL</AppText>
            </View>
          </View>

          <AppText style={styles.bio}>Trading what happens next.</AppText>

          <View style={styles.joinedRow}>
            <Calendar width={15} height={15} color="rgba(255,255,255,0.48)" strokeWidth={1.8} />
            <AppText style={styles.joinedText}>Joined May 2024</AppText>
          </View>
        </View>

        {/* Videos / Liked / Saved tabs */}
        <ProfileTabs tabs={PROFILE_TABS} activeTab={activeTab} onChangeTab={setActiveTab} />

        {/* 3-column video grid */}
        <Animated.View style={[styles.videoGrid, gridStyle]}>
          {videos.map((video) => (
            <Pressable
              key={video.id}
              accessibilityRole="button"
              accessibilityLabel={`Watch video with ${video.views} views`}
              onPress={() => router.push('/(app)/(tabs)' as never)}
              style={({ pressed }) => [
                styles.videoTile,
                { width: tileWidth, height: tileHeight },
                pressed && styles.pressed,
              ]}
            >
              <Image source={video.thumbnail} style={StyleSheet.absoluteFill} contentFit="cover" />
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.62)']}
                style={styles.tileScrim}
              />
              <View style={styles.viewsRow}>
                <PlaySolid width={11} height={11} color={palette.white} />
                <AppText style={styles.viewsText}>{video.views}</AppText>
              </View>
            </Pressable>
          ))}
        </Animated.View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingBottom: 112,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  managePill: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 19,
    color: palette.white,
  },
  shareButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBlock: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#242424',
  },
  handle: {
    marginTop: 18,
    fontFamily: Fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: palette.white,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 10,
  },
  statPair: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  statNumber: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 19,
    color: palette.white,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 19,
    color: 'rgba(255, 255, 255, 0.52)',
  },
  bio: {
    marginTop: 12,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: 'rgba(255, 255, 255, 0.90)',
  },
  joinedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },
  joinedText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.50)',
  },
  videoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    paddingTop: 2,
  },
  videoTile: {
    backgroundColor: '#222222',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  tileScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 44,
  },
  viewsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  viewsText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.white,
  },
  pressed: {
    opacity: 0.78,
  },
});

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, NavArrowLeft, PlaySolid, ShareIos } from 'iconoir-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import {
  FollowListModal,
  type FollowListTab,
} from '@/features/profile/components/FollowListModal';
import {
  fetchJupiterProfileStats,
  fetchUserProfileByHandle,
  type BackendProfile,
} from '@/services/api/profileApi';
import { followCreatorApi, unfollowCreatorApi } from '@/services/api/socialApi';
import { AvatarImages } from '@/shared/data/images';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatCompact, formatUsd } from '@/shared/utils/format';

export function UserProfileScreen() {
  const router = useRouter();
  const { handle } = useLocalSearchParams<{ handle?: string }>();
  const { showToast } = useToast();
  const { address } = useWallet();
  const { width } = useWindowDimensions();

  const normalizedHandle = (Array.isArray(handle) ? handle[0] : handle ?? '').replace(/^@/, '');
  const [user, setUser] = useState<BackendProfile | null>(null);
  const [creatorVideos, setCreatorVideos] = useState<
    { id: string; thumbnail: { uri: string }; views: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [volUsd, setVolUsd] = useState(0);
  const [pnlUsd, setPnlUsd] = useState(0);
  const [followModal, setFollowModal] = useState<FollowListTab | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!normalizedHandle) return;
    let active = true;
    fetchUserProfileByHandle(normalizedHandle)
      .then((view) => {
        if (!active) return;
        setUser(view.user);
        setFollowing(Boolean(view.user.isFollowing));
        setFollowerCount(view.user.followerCount);
        setCreatorVideos(
          (view.videos?.items ?? [])
            .filter((item) => Boolean(item?.reel?.id))
            .map((item) => ({
              id: item.reel.id,
              thumbnail: { uri: item.reel.thumbnailUrl ?? item.reel.videoUrl ?? 'https://placehold.co/360x512' },
              views: formatCompact(item.reel.viewCount ?? 0),
            })),
        );
        setLoading(false);
        setError(null);

        if (view.user.walletAddress) {
          fetchJupiterProfileStats(view.user.walletAddress)
            .then((stats) => {
              if (!active) return;
              setVolUsd(stats.volumeUsd);
              setPnlUsd(stats.pnlUsd);
            })
            .catch(() => {
              // Wallet may have no Jupiter prediction history yet
            });
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unable to load user profile.';
        console.error('[user-profile] Failed to load profile:', err);
        if (!active) return;
        setLoading(false);
        setError(msg);
      });
    return () => {
      active = false;
    };
  }, [normalizedHandle, reloadTick]);

  const handleRefresh = useCallback(async () => {
    setReloadTick((t) => t + 1);
  }, []);
  const { refreshing, onRefresh } = usePullToRefresh(handleRefresh);

  const displayHandle = `@${user?.username ?? normalizedHandle}`;
  const bio = user?.bio ?? '';
  const tileWidth = Math.floor((width - 4) / 3);
  const tileHeight = Math.round(tileWidth * 1.42);

  // Optimistic Follow / Unfollow with rollback
  const handleToggleFollow = useCallback(() => {
    const targetUsername = user?.username ?? normalizedHandle;
    if (!targetUsername) return;
    const prevFollowing = following;
    const prevCount = followerCount;
    const nextFollowing = !prevFollowing;

    setFollowing(nextFollowing);
    setFollowerCount(Math.max(0, prevCount + (nextFollowing ? 1 : -1)));
    showToast(nextFollowing ? `Following ${displayHandle}` : `Unfollowed ${displayHandle}`);

    const req = nextFollowing
      ? followCreatorApi(targetUsername, address)
      : unfollowCreatorApi(targetUsername, address);

    req.catch((err: unknown) => {
      console.error('[user-profile] Follow failed, rolling back:', err);
      setFollowing(prevFollowing);
      setFollowerCount(prevCount);
      showToast(err instanceof Error ? err.message : 'Could not update follow');
    });
  }, [address, displayHandle, followerCount, following, normalizedHandle, showToast, user?.username]);

  const handleShare = () => {
    void Share.share({
      message: `Check out ${displayHandle} on Next.`,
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
        {/* Top bar: Back left, Follow + Share right */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
          >
            <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={2} />
          </Pressable>

          <View style={styles.topRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={following ? 'Following creator' : 'Follow creator'}
              onPress={handleToggleFollow}
              style={({ pressed }) => [
                styles.followPill,
                following && styles.followingPill,
                pressed && styles.pressed,
              ]}
            >
              <AppText style={styles.followText}>{following ? 'Following' : 'Follow'}</AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share profile"
              onPress={handleShare}
              style={({ pressed }) => [styles.circleButton, pressed && styles.pressed]}
            >
              <ShareIos width={18} height={18} color={palette.white} strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        {/* Identity block */}
        <View style={styles.profileBlock}>
          {loading ? (
            <ActivityIndicator color={palette.primary} style={{ marginVertical: 20 }} />
          ) : error ? (
            <AppText variant="caption" color="danger">
              {error}
            </AppText>
          ) : null}

          <Image
            source={user?.avatarUrl ? { uri: user.avatarUrl } : AvatarImages.you}
            style={styles.avatar}
            contentFit="cover"
          />

          <AppText style={styles.handle}>{displayHandle}</AppText>

          <View style={styles.statsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View followers"
              onPress={() => setFollowModal('followers')}
              style={styles.statPair}
            >
              <AppText style={styles.statNumber}>{formatCompact(followerCount)}</AppText>
              <AppText style={styles.statLabel}>Followers</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View following"
              onPress={() => setFollowModal('following')}
              style={styles.statPair}
            >
              <AppText style={styles.statNumber}>
                {formatCompact(user?.followingCount ?? 0)}
              </AppText>
              <AppText style={styles.statLabel}>Following</AppText>
            </Pressable>
          </View>

          <View style={[styles.statsRow, styles.statsRowSecondary]}>
            <View style={styles.statPair}>
              <AppText style={styles.statNumber}>
                {formatUsd(volUsd, { compact: true })}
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

          {bio ? <AppText style={styles.bio}>{bio}</AppText> : null}

          <View style={styles.joinedRow}>
            <Calendar width={15} height={15} color="rgba(255,255,255,0.48)" strokeWidth={1.8} />
            <AppText style={styles.joinedText}>On Next</AppText>
          </View>
        </View>

        {/* Videos tab */}
        <View style={styles.tabsBar}>
          <View style={styles.tabItemActive}>
            <AppText style={styles.tabLabelActive}>Videos</AppText>
          </View>
        </View>

        {/* 3-column video grid */}
        <View style={styles.videoGrid}>
          {creatorVideos.map((video) => (
            <Pressable
              key={video.id}
              accessibilityRole="button"
              accessibilityLabel={`Watch video with ${video.views} views`}
              onPress={() => router.back()}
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
        </View>
      </ScrollView>

      {normalizedHandle ? (
        <FollowListModal
          visible={followModal !== null}
          username={user?.username ?? normalizedHandle}
          initialTab={followModal ?? 'followers'}
          onClose={() => setFollowModal(null)}
        />
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingBottom: 48,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followPill: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingPill: {
    backgroundColor: '#262626',
  },
  followText: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 19,
    color: palette.white,
  },
  profileBlock: {
    paddingHorizontal: 20,
    paddingTop: 14,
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
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.8,
    color: palette.white,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    marginTop: 10,
  },
  statsRowSecondary: {
    marginTop: 6,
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
  tabsBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabItemActive: {
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: palette.primary,
    marginBottom: -1,
  },
  tabLabelActive: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 19,
    color: palette.white,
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

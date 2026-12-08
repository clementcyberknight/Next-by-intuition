import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookmarkSolid,
  ChatBubble,
  Check,
  Heart,
  HeartSolid,
  MoreHoriz,
  MusicNote,
  NavArrowRight,
  Plus,
  ShareIos,
} from 'iconoir-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTabBarHeight } from '@/design/components/AppTabBar';
import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import {
  isReelLikedLocal,
  isReelSaved,
  setReelLikedLocal,
  toggleReelSaved,
} from '@/features/reels/services/reelLibrary';
import {
  followCreatorApi,
  likeVideoApi,
  unfollowCreatorApi,
  unlikeVideoApi,
} from '@/services/api/socialApi';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatCompact } from '@/shared/utils/format';

type ReelCardProps = {
  reel: Reel;
  height: number;
  isActive?: boolean;
  onOpenComments: (reel: Reel) => void;
};

export function ReelCard({
  reel,
  height,
  isActive = false,
  onOpenComments,
}: ReelCardProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { address } = useWallet();
  const tabBarHeight = useTabBarHeight();

  const [prevReelId, setPrevReelId] = useState(reel.id);
  const [liked, setLiked] = useState(() => Boolean(reel.liked) || isReelLikedLocal(reel.id));
  const [likeCount, setLikeCount] = useState(reel.likes);
  const [saved, setSaved] = useState(() => isReelSaved(reel.id));
  const [following, setFollowing] = useState(Boolean(reel.following));
  const [userPaused, setUserPaused] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);

  // FlashList recycles ReelCard instances across swipes — reset per-reel state
  // synchronously whenever the bound reel changes so likes/saves/follows never leak.
  if (prevReelId !== reel.id) {
    setPrevReelId(reel.id);
    setLiked(Boolean(reel.liked) || isReelLikedLocal(reel.id));
    setLikeCount(reel.likes);
    setSaved(isReelSaved(reel.id));
    setFollowing(Boolean(reel.following));
    setUserPaused(false);
    setCaptionExpanded(false);
  }

  const MAX_COLLAPSED_CAPTION_CHARS = 85;
  const MAX_COLLAPSED_TAGS = 3;
  const hasLongContent =
    reel.caption.length > MAX_COLLAPSED_CAPTION_CHARS || reel.tags.length > MAX_COLLAPSED_TAGS;
  const visibleTags = captionExpanded ? reel.tags : reel.tags.slice(0, MAX_COLLAPSED_TAGS);

  const videoSource = useMemo(
    () => (reel.videoUrl ? { uri: reel.videoUrl, useCaching: true } : null),
    [reel.videoUrl],
  );

  const player = useVideoPlayer(videoSource, (instance) => {
    instance.loop = true;
  });

  useEffect(() => {
    if (!reel.videoUrl) return;
    if (isActive && !userPaused) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, player, reel.videoUrl, userPaused]);

  const lastTapRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartScale = useSharedValue(0);
  const heartOpacity = useSharedValue(0);

  const heartBurstStyle = useAnimatedStyle(() => ({
    opacity: heartOpacity.value,
    transform: [{ scale: heartScale.value }],
  }));

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const triggerHeartBurst = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    heartScale.set(0.4);
    heartOpacity.set(1);
    heartScale.set(
      withSequence(
        withSpring(1.15, { damping: 10, stiffness: 260 }),
        withTiming(1, { duration: 120 }),
        withDelay(280, withTiming(1.35, { duration: 200 })),
      ),
    );
    heartOpacity.set(withDelay(400, withTiming(0, { duration: 220 })));
  }, [heartOpacity, heartScale]);

  const handleTogglePlay = useCallback(() => {
    if (!reel.videoUrl) return;
    setUserPaused((prev) => !prev);
  }, [reel.videoUrl]);

  // Optimistic Like / Unlike with automatic rollback on failure
  const handleToggleLike = useCallback(() => {
    const prevLiked = liked;
    const prevCount = likeCount;
    const nextLiked = !prevLiked;

    setLiked(nextLiked);
    setLikeCount(Math.max(0, prevCount + (nextLiked ? 1 : -1)));
    setReelLikedLocal(reel, nextLiked);

    const req = nextLiked
      ? likeVideoApi(reel.id, address)
      : unlikeVideoApi(reel.id, address);

    req
      .then((res) => {
        setLiked(res.liked);
        setLikeCount(res.likeCount);
        setReelLikedLocal(reel, res.liked);
      })
      .catch((err: unknown) => {
        console.error('[reel] Like toggle failed, rolling back:', err);
        setLiked(prevLiked);
        setLikeCount(prevCount);
        setReelLikedLocal(reel, prevLiked);
        showToast(err instanceof Error ? err.message : 'Could not update like');
      });
  }, [address, likeCount, liked, reel, showToast]);

  // Double-tap always likes (never unlikes) + plays heart burst animation
  const handleDoubleTapLike = useCallback(() => {
    triggerHeartBurst();
    if (liked) return;
    const prevCount = likeCount;
    setLiked(true);
    setLikeCount(prevCount + 1);
    setReelLikedLocal(reel, true);

    likeVideoApi(reel.id, address)
      .then((res) => {
        setLiked(res.liked);
        setLikeCount(res.likeCount);
        setReelLikedLocal(reel, res.liked);
      })
      .catch((err: unknown) => {
        console.error('[reel] Double-tap like failed, rolling back:', err);
        setLiked(false);
        setLikeCount(prevCount);
        setReelLikedLocal(reel, false);
        showToast(err instanceof Error ? err.message : 'Could not update like');
      });
  }, [address, likeCount, liked, reel, showToast, triggerHeartBurst]);

  const handleVideoPress = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      lastTapRef.current = 0;
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      handleDoubleTapLike();
      return;
    }
    lastTapRef.current = now;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      handleTogglePlay();
    }, 260);
  }, [handleDoubleTapLike, handleTogglePlay]);

  // Optimistic Follow / Unfollow with automatic rollback on failure
  const handleToggleFollow = useCallback(() => {
    const prevFollowing = following;
    const nextFollowing = !prevFollowing;

    setFollowing(nextFollowing);
    showToast(
      nextFollowing ? `Following @${reel.author.handle}` : `Unfollowed @${reel.author.handle}`,
    );

    const req = nextFollowing
      ? followCreatorApi(reel.author.handle, address)
      : unfollowCreatorApi(reel.author.handle, address);

    req
      .then((res) => {
        setFollowing(res.following);
      })
      .catch((err: unknown) => {
        console.error('[reel] Follow toggle failed, rolling back:', err);
        setFollowing(prevFollowing);
        showToast(err instanceof Error ? err.message : 'Could not update follow');
      });
  }, [address, following, reel.author.handle, showToast]);

  const openTrade = useCallback(() => {
    router.push({
      pathname: '/(app)/market/[id]',
      params: { id: reel.trade.marketId },
    } as never);
  }, [reel.trade.marketId, router]);

  const openCreatorProfile = useCallback(() => {
    router.push({
      pathname: '/(app)/user/[handle]',
      params: { handle: reel.author.handle },
    } as never);
  }, [reel.author.handle, router]);

  return (
    <View style={[styles.card, { height }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={handleVideoPress}>
        <Image
          source={reel.image}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={260}
        />
        {reel.videoUrl ? (
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
          />
        ) : null}
      </Pressable>
      <View style={styles.heartBurstWrap} pointerEvents="none">
        <Animated.View style={heartBurstStyle}>
          <HeartSolid width={92} height={92} color={palette.red} fill={palette.red} />
        </Animated.View>
      </View>
      <LinearGradient
        colors={['rgba(0,0,0,0.64)', 'rgba(0,0,0,0.04)', 'rgba(0,0,0,0.10)', 'rgba(0,0,0,0.94)']}
        locations={[0, 0.22, 0.48, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Right action rail */}
      <View style={[styles.rail, { bottom: tabBarHeight + 52 }]}>
        <View style={styles.avatarWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${reel.author.name}'s profile`}
            onPress={openCreatorProfile}
          >
            <Avatar source={reel.author.avatar} size={44} ring="white" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={following ? 'Following creator' : 'Follow creator'}
            onPress={handleToggleFollow}
            style={[styles.followButton, following && styles.followingButton]}
          >
            {following ? (
              <Check width={12} height={12} color={palette.white} strokeWidth={2.6} />
            ) : (
              <Plus width={13} height={13} color={palette.white} strokeWidth={2.6} />
            )}
          </Pressable>
        </View>

        <ReelAction
          label={formatCompact(likeCount)}
          accessibilityLabel="Like this reel"
          onPress={handleToggleLike}
        >
          {liked ? (
            <HeartSolid width={27} height={27} color={palette.red} fill={palette.red} />
          ) : (
            <Heart width={27} height={27} color={palette.white} strokeWidth={1.8} />
          )}
        </ReelAction>

        <ReelAction
          label={formatCompact(reel.comments)}
          accessibilityLabel="Open comments"
          onPress={() => onOpenComments(reel)}
        >
          <ChatBubble width={26} height={26} color={palette.white} strokeWidth={1.7} />
        </ReelAction>

        <ReelAction
          label={formatCompact(reel.shares)}
          accessibilityLabel="Share this reel"
          onPress={() => {
            void Share.share({
              message: `${reel.author.name} on Next: ${reel.caption}\n\nTrade this market on Next.`,
            });
          }}
        >
          <ShareIos width={26} height={26} color={palette.white} strokeWidth={1.7} />
        </ReelAction>

        <ReelAction
          label={formatCompact(reel.saves + (saved ? 1 : 0))}
          accessibilityLabel="Save this reel"
          onPress={() => {
            const nextSaved = toggleReelSaved(reel);
            setSaved(nextSaved);
            showToast(nextSaved ? 'Saved to your profile' : 'Removed from saved');
          }}
        >
          {saved ? (
            <BookmarkSolid width={24} height={24} color={palette.primary} fill={palette.primary} />
          ) : (
            <Bookmark width={24} height={24} color={palette.white} strokeWidth={1.7} />
          )}
        </ReelAction>

        <ReelAction
          label=""
          accessibilityLabel="More options"
          onPress={() => showToast('More options')}
        >
          <MoreHoriz width={24} height={24} color={palette.white} strokeWidth={1.7} />
        </ReelAction>
      </View>

      {/* Caption + trade overlay */}
      <View style={[styles.content, { bottom: tabBarHeight + 24 }]}>
        {reel.location ? (
          <AppText variant="micro" style={styles.location}>
            {reel.location}
          </AppText>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Trade ${reel.trade.label}`}
          onPress={openTrade}
          style={({ pressed }) => [styles.tradeCard, pressed && styles.pressed]}
        >
          <View style={styles.tradeIcon}>
            {reel.trade.side === 'YES' ? (
              <ArrowUp width={18} height={18} color={palette.primary} strokeWidth={2.2} />
            ) : (
              <ArrowDown width={18} height={18} color={palette.primary} strokeWidth={2.2} />
            )}
          </View>
          <View style={styles.tradeCopy}>
            <AppText style={styles.tradeLabel} numberOfLines={1}>
              {reel.trade.label}
            </AppText>
            <View style={styles.tradeMeta}>
              <AppText style={[styles.sideText, { color: palette.primary }]}>
                {reel.trade.side} {reel.trade.price}¢
              </AppText>
              <AppText
                style={[
                  styles.changeText,
                  { color: reel.trade.change >= 0 ? palette.green : palette.red },
                ]}
              >
                {reel.trade.change >= 0 ? '+' : ''}
                {reel.trade.change}%
              </AppText>
            </View>
          </View>
          <NavArrowRight width={18} height={18} color={palette.textTertiary} strokeWidth={1.8} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${reel.author.name}'s profile`}
          onPress={openCreatorProfile}
          style={styles.authorRow}
        >
          <Avatar source={reel.author.avatar} size={28} ring="primary" />
          <AppText style={styles.authorName}>{reel.author.name}</AppText>
          <AppText variant="caption" style={styles.followers}>
            {reel.author.followers}
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={captionExpanded ? 'Show less' : 'Show more'}
          disabled={!hasLongContent}
          onPress={() => setCaptionExpanded((prev) => !prev)}
          style={styles.captionWrap}
        >
          <AppText
            style={styles.caption}
            numberOfLines={captionExpanded ? undefined : 2}
          >
            {reel.caption}
          </AppText>

          {visibleTags.length > 0 ? (
            <View style={styles.tagRow}>
              {visibleTags.map((tag) => (
                <AppText key={tag} style={styles.tag}>
                  #{tag}
                </AppText>
              ))}
              {!captionExpanded && reel.tags.length > MAX_COLLAPSED_TAGS ? (
                <AppText style={styles.seeMoreText}>
                  +{reel.tags.length - MAX_COLLAPSED_TAGS} more
                </AppText>
              ) : null}
            </View>
          ) : null}

          {hasLongContent ? (
            <AppText style={styles.seeMoreLink}>
              {captionExpanded ? 'See less' : 'See more'}
            </AppText>
          ) : null}
        </Pressable>

        <View style={styles.audioRow}>
          <MusicNote width={14} height={14} color={palette.white} strokeWidth={1.8} />
          <View style={styles.audioTrack}>
            <AppText variant="caption" style={styles.audioText} numberOfLines={1}>
              {reel.audio}
            </AppText>
          </View>
        </View>
      </View>

      <View style={[styles.soundButton, { bottom: tabBarHeight + 12 }]}>
        <MusicNote width={18} height={18} color={palette.white} strokeWidth={1.8} />
      </View>
    </View>
  );
}

function ReelAction({
  children,
  label,
  accessibilityLabel,
  onPress,
}: {
  children: React.ReactNode;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
    >
      {children}
      {label ? <AppText style={styles.actionLabel}>{label}</AppText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: palette.black,
    overflow: 'hidden',
  },
  heartBurstWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  rail: {
    position: 'absolute',
    right: 10,
    width: 52,
    alignItems: 'center',
    gap: 18,
    zIndex: 3,
  },
  avatarWrap: {
    marginBottom: 2,
  },
  followButton: {
    position: 'absolute',
    bottom: -8,
    alignSelf: 'center',
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: palette.black,
  },
  followingButton: {
    backgroundColor: palette.offWhite,
  },
  action: {
    alignItems: 'center',
    gap: 4,
  },
  actionPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.92 }],
  },
  actionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.white,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowRadius: 5,
  },
  content: {
    position: 'absolute',
    left: 16,
    right: 72,
    zIndex: 2,
    gap: 9,
  },
  location: {
    color: 'rgba(255,255,255,0.65)',
  },
  tradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(12,12,14,0.82)',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
    padding: 10,
    paddingRight: 12,
  },
  tradeIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: palette.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tradeCopy: {
    flex: 1,
    gap: 3,
  },
  tradeLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 15,
    color: palette.white,
  },
  tradeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sideText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 11,
    lineHeight: 14,
  },
  changeText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 10,
    lineHeight: 13,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  authorName: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    color: palette.white,
  },
  followers: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
  },
  captionWrap: {
    gap: 4,
  },
  caption: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.92)',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  seeMoreText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(255,255,255,0.6)',
  },
  seeMoreLink: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(255,255,255,0.78)',
    marginTop: 1,
  },
  tag: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: palette.primary,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 1,
  },
  audioTrack: {
    flex: 1,
    overflow: 'hidden',
  },
  audioText: {
    color: 'rgba(255,255,255,0.62)',
  },
  soundButton: {
    position: 'absolute',
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
    zIndex: 2,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.985 }],
  },
});

import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { ReelCard } from '@/features/reels/components/ReelCard';
import { ReelCommentsSheet } from '@/features/reels/components/ReelCommentsSheet';
import { ReelSearchSheet } from '@/features/reels/components/ReelSearchSheet';
import { ReelsHeader } from '@/features/reels/components/ReelsHeader';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import {
  clearWatchedReels,
  getCachedReels,
  initReelVideoCache,
  markReelWatched,
  mergeFreshReels,
  prefetchUpcomingReels,
  saveCachedReels,
  type ReelFeedTab,
} from '@/features/reels/services/reelCache';
import { fetchBackendReelsFeed } from '@/services/api/jupiterApi';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';

type FeedState = {
  items: Reel[];
  loading: boolean;
  error: string | null;
};

const keyExtractor = (item: Reel) => item.id;
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

export function ReelsScreen() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlashListRef<Reel>>(null);
  const [tab, setTab] = useState<ReelFeedTab>('Reels');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commentReel, setCommentReel] = useState<Reel | null>(null);
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');
  const activeReelIdRef = useRef<string | null>(null);
  const manualRefreshRef = useRef(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<FeedState>(() => {
    const cached = getCachedReels('Reels');
    return {
      items: cached,
      loading: cached.length === 0,
      error: null,
    };
  });

  useEffect(() => {
    initReelVideoCache();
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => {
      sub.remove();
    };
  }, []);

  const handleChangeTab = useCallback((nextTab: ReelFeedTab) => {
    setTab(nextTab);
    setActiveReelId(null);
    activeReelIdRef.current = null;
    manualRefreshRef.current = false;
    const cached = getCachedReels(nextTab);
    setState({
      items: cached,
      loading: cached.length === 0,
      error: null,
    });
  }, []);

  useEffect(() => {
    let active = true;
    const isManual = manualRefreshRef.current;

    fetchBackendReelsFeed(20, tab === 'Friends')
      .then((freshItems) => {
        if (!active) return;
        manualRefreshRef.current = false;
        saveCachedReels(tab, freshItems);
        setState((prev) => ({
          items: mergeFreshReels(prev.items, freshItems, activeReelIdRef.current, isManual),
          loading: false,
          error: null,
        }));
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Unable to load video feed.';
        if (!active) return;
        manualRefreshRef.current = false;
        setState((prev) => {
          if (prev.items.length > 0) {
            console.warn('[reels] Background feed refresh failed (using cached reels):', message);
            return { items: prev.items, loading: false, error: null };
          }
          console.warn('[reels] Failed to load backend feed:', message);
          return { items: prev.items, loading: false, error: message };
        });
      });

    return () => {
      active = false;
    };
  }, [reloadTick, tab]);

  const loadFeed = useCallback(async () => {
    manualRefreshRef.current = true;
    setReloadTick((t) => t + 1);
  }, []);

  const { refreshing, onRefresh } = usePullToRefresh(loadFeed);

  const feed = state.items;

  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);
  const handleCloseComments = useCallback(() => setCommentReel(null), []);

  const currentActiveId = activeReelId ?? feed[0]?.id ?? null;

  useEffect(() => {
    activeReelIdRef.current = currentActiveId;
    if (!currentActiveId) return;

    const activeIdx = feed.findIndex((item) => item.id === currentActiveId);
    if (activeIdx >= 0) {
      prefetchUpcomingReels(feed, activeIdx);
    }

    // Mark reel as watched once the user has watched it for at least 2.5 seconds.
    const watchTimer = setTimeout(() => {
      markReelWatched(currentActiveId);
    }, 2_500);

    return () => {
      clearTimeout(watchTimer);
    };
  }, [currentActiveId, feed]);

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Reel>[] }) => {
      const firstVisible = viewableItems.find((entry) => entry.isViewable && entry.item);
      if (firstVisible?.item) {
        const previousId = activeReelIdRef.current;
        if (previousId && previousId !== firstVisible.item.id) {
          markReelWatched(previousId);
        }
        setActiveReelId(firstVisible.item.id);
      }
    },
    [],
  );

  const handleWatchAgain = useCallback(() => {
    clearWatchedReels();
    manualRefreshRef.current = true;
    const cached = getCachedReels(tab);
    setState({ items: cached, loading: cached.length === 0, error: null });
    setReloadTick((t) => t + 1);
  }, [tab]);

  const renderItem = useCallback(
    ({ item }: { item: Reel }) => (
      <ReelCard
        reel={item}
        height={height}
        isActive={isScreenFocused && isAppActive && item.id === currentActiveId}
        onOpenComments={setCommentReel}
      />
    ),
    [currentActiveId, height, isAppActive, isScreenFocused],
  );

  const openSearchResult = useCallback(
    (reel: Reel) => {
      setSearchOpen(false);
      const index = feed.findIndex((entry) => entry.id === reel.id);
      if (index < 0) return;
      // Every page is exactly one viewport tall, so the offset is deterministic.
      listRef.current?.scrollToOffset({ offset: index * height, animated: false });
    },
    [feed, height],
  );

  const emptyComponent = useMemo(() => {
    if (state.loading) {
      return (
        <View style={[styles.centerState, { height }]}>
          <ActivityIndicator color={palette.primary} />
          <AppText variant="caption" color="textSecondary">
            Loading reels…
          </AppText>
        </View>
      );
    }

    if (state.error) {
      return (
        <View style={[styles.centerState, { height }]}>
          <AppText variant="heading">Couldn&apos;t load reels</AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {state.error}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading reels"
            onPress={() => void loadFeed()}
            style={styles.retryBtn}
          >
            <AppText variant="label" color="white">
              Try again
            </AppText>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.centerState, { height }]}>
        <AppText variant="heading">You&apos;re all caught up</AppText>
        <AppText variant="body" color="textSecondary" align="center">
          You&apos;ve watched all available reels. Pull to refresh for new ones or replay watched reels.
        </AppText>
        <View style={styles.emptyActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh reels"
            onPress={() => void loadFeed()}
            style={styles.retryBtn}
          >
            <AppText variant="label" color="white">
              Refresh
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Watch reels again"
            onPress={handleWatchAgain}
            style={styles.secondaryBtn}
          >
            <AppText variant="label" color="white">
              Watch again
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  }, [handleWatchAgain, height, loadFeed, state.error, state.loading]);

  return (
    <View style={styles.screen}>
      <FlashList
        key={tab}
        ref={listRef}
        data={feed}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        viewabilityConfig={VIEWABILITY_CONFIG}
        onViewableItemsChanged={handleViewableItemsChanged}
        ListEmptyComponent={emptyComponent}
        pagingEnabled
        snapToInterval={height}
        decelerationRate="fast"
        disableIntervalMomentum
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.white}
            colors={[palette.primary]}
            progressBackgroundColor={palette.surface}
            progressViewOffset={insets.top + 56}
          />
        }
      />

      <ReelsHeader
        tab={tab}
        onChangeTab={handleChangeTab}
        onOpenSearch={handleOpenSearch}
      />

      {commentReel ? (
        <ReelCommentsSheet reel={commentReel} onClose={handleCloseComments} />
      ) : null}

      {searchOpen ? (
        <ReelSearchSheet
          feed={feed}
          onClose={handleCloseSearch}
          onSelect={openSearchResult}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  centerState: {
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.primary,
  },
  secondaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
  },
});

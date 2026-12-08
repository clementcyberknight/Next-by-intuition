import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
  const [tab, setTab] = useState<'Reels' | 'Friends'>('Reels');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commentReel, setCommentReel] = useState<Reel | null>(null);
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<FeedState>({
    items: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;

    fetchBackendReelsFeed(20, tab === 'Friends')
      .then((items) => {
        if (!active) return;
        setState({ items, loading: false, error: null });
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Unable to load video feed.';
        console.error('[reels] Failed to load backend feed:', err);
        if (!active) return;
        setState((prev) => ({ items: prev.items, loading: false, error: message }));
      });

    return () => {
      active = false;
    };
  }, [reloadTick, tab]);

  const loadFeed = useCallback(async () => {
    setReloadTick((t) => t + 1);
  }, []);

  const { refreshing, onRefresh } = usePullToRefresh(loadFeed);

  const feed = state.items;

  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);
  const handleCloseComments = useCallback(() => setCommentReel(null), []);

  const currentActiveId = activeReelId ?? feed[0]?.id ?? null;

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Reel>[] }) => {
      const firstVisible = viewableItems.find((entry) => entry.isViewable && entry.item);
      if (firstVisible?.item) {
        setActiveReelId(firstVisible.item.id);
      }
    },
    [],
  );

  const renderItem = useCallback(
    ({ item }: { item: Reel }) => (
      <ReelCard
        reel={item}
        height={height}
        isActive={item.id === currentActiveId}
        onOpenComments={setCommentReel}
      />
    ),
    [currentActiveId, height],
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
        <AppText variant="heading">No reels yet</AppText>
        <AppText variant="body" color="textSecondary" align="center">
          Upload or seed videos on the backend to see them here.
        </AppText>
      </View>
    );
  }, [height, loadFeed, state.error, state.loading]);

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
        onChangeTab={setTab}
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
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.primary,
  },
});

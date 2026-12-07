import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useCallback, useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReelCard } from '@/features/reels/components/ReelCard';
import { ReelCommentsSheet } from '@/features/reels/components/ReelCommentsSheet';
import { ReelSearchSheet } from '@/features/reels/components/ReelSearchSheet';
import { ReelsHeader } from '@/features/reels/components/ReelsHeader';
import { REELS } from '@/features/reels/data/reels';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import { palette } from '@/design/foundations/colors';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';

export function ReelsScreen() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlashListRef<Reel>>(null);
  const [tab, setTab] = useState<'Reels' | 'Friends'>('Reels');
  const [searchOpen, setSearchOpen] = useState(false);
  const [commentReel, setCommentReel] = useState<Reel | null>(null);
  const [refreshOffset, setRefreshOffset] = useState(0);

  const baseFeed = useMemo(
    () =>
      tab === 'Reels'
        ? REELS
        : REELS.filter((reel) =>
            ['frankdegods', 'ciphervoyager', 'everythingempt0'].includes(reel.author.handle)
          ),
    [tab]
  );

  const feed = useMemo(() => {
    if (baseFeed.length <= 1 || refreshOffset === 0) return baseFeed;
    const shift = refreshOffset % baseFeed.length;
    return [...baseFeed.slice(shift), ...baseFeed.slice(0, shift)];
  }, [baseFeed, refreshOffset]);

  const { refreshing, onRefresh } = usePullToRefresh(() => {
    setRefreshOffset((current) => current + 1);
  });

  const renderItem = useCallback(
    ({ item }: { item: Reel }) => (
      <ReelCard reel={item} height={height} onOpenComments={setCommentReel} />
    ),
    [height]
  );

  const openSearchResult = (reel: Reel) => {
    setSearchOpen(false);
    const index = feed.findIndex((entry) => entry.id === reel.id);
    if (index < 0) return;
    // Every page is exactly one viewport tall, so the offset is deterministic.
    listRef.current?.scrollToOffset({ offset: index * height, animated: false });
  };

  return (
    <View style={styles.screen}>
      <FlashList
        key={tab}
        ref={listRef}
        data={feed}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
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
        onOpenSearch={() => setSearchOpen(true)}
      />

      {commentReel ? (
        <ReelCommentsSheet
          reel={commentReel}
          onClose={() => setCommentReel(null)}
        />
      ) : null}

      {searchOpen ? (
        <ReelSearchSheet
          feed={feed}
          onClose={() => setSearchOpen(false)}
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
});

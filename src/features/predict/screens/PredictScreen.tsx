import { FlashList } from '@shopify/flash-list';
import { Search, Xmark } from 'iconoir-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { CategoryTabs } from '@/features/predict/components/CategoryTabs';
import { LiveMarketCard } from '@/features/predict/components/LiveMarketCard';
import { MarketCard } from '@/features/predict/components/MarketCard';
import { MARKET_CATEGORIES } from '@/features/predict/data/markets';
import type { Market, MarketCategory } from '@/features/predict/domain/types';
import { fetchJupiterMarkets } from '@/services/api/jupiterApi';
import { searchJupiterMarkets } from '@/services/api/uploadApi';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';

type MarketsState = {
  items: Market[];
  liveItems: Market[];
  loading: boolean;
  error: string | null;
};

const keyExtractor = (item: Market) => item.id;
const renderMarketItem = ({ item }: { item: Market }) => <MarketCard market={item} />;
const ItemSeparator = () => <View style={styles.separator} />;

function dedupeMarkets(lists: Market[][]): Market[] {
  const seen = new Set<string>();
  const out: Market[] = [];
  for (const list of lists) {
    for (const m of list) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(m);
    }
  }
  return out;
}

function fetchCategoryMarkets(category: MarketCategory): Promise<{ items: Market[]; liveItems: Market[] }> {
  const requests = (() => {
    switch (category) {
      case 'Live':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'crypto', filter: 'live', limit: 15 }),
          fetchJupiterMarkets({ filter: 'live', limit: 15 }),
          fetchJupiterMarkets({ filter: 'trending', limit: 30 }),
        ]);
      case 'Crypto':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'crypto', filter: 'live', limit: 15 }),
          fetchJupiterMarkets({ category: 'crypto', limit: 30 }),
        ]);
      case 'Politics':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'politics', limit: 30 }),
        ]);
      case 'Sport':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'sports', filter: 'live', limit: 15 }),
          fetchJupiterMarkets({ category: 'sports', limit: 30 }),
        ]);
      case 'Esports':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'esports', filter: 'live', limit: 15 }),
          fetchJupiterMarkets({ category: 'esports', limit: 30 }),
        ]);
      case 'Economics':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'economics', limit: 20 }),
          fetchJupiterMarkets({ category: 'finance', limit: 20 }),
        ]);
      case 'Tech':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'tech', limit: 30 }),
        ]);
      case 'Culture':
        return Promise.allSettled([
          fetchJupiterMarkets({ category: 'culture', limit: 30 }),
        ]);
    }
  })();

  return requests.then((results) => {
    const fulfilled = results
      .filter((r): r is PromiseFulfilledResult<Market[]> => r.status === 'fulfilled')
      .map((r) => r.value);

    if (fulfilled.length === 0) {
      const firstErr = results.find(
        (r): r is PromiseRejectedResult => r.status === 'rejected',
      );
      throw firstErr?.reason instanceof Error
        ? firstErr.reason
        : new Error('Unable to load Jupiter prediction markets.');
    }

    const livePool =
      category === 'Live'
        ? dedupeMarkets([fulfilled[0] ?? [], fulfilled[1] ?? []])
        : category === 'Crypto' || category === 'Sport' || category === 'Esports'
          ? (fulfilled[0] ?? [])
          : [];

    const sortedLive = [...livePool].sort((a, b) => {
      const aRank = a.frequency === '5m' ? 0 : a.frequency === '15m' ? 1 : 2;
      const bRank = b.frequency === '5m' ? 0 : b.frequency === '15m' ? 1 : 2;
      return aRank - bRank;
    });

    const liveIds = new Set(sortedLive.map((m) => m.id));
    const normalPool =
      category === 'Live'
        ? (fulfilled[2] ?? [])
        : category === 'Crypto' || category === 'Sport' || category === 'Esports'
          ? (fulfilled[1] ?? [])
          : dedupeMarkets(fulfilled);
    const normalItems = normalPool.filter((m) => !liveIds.has(m.id));

    return {
      items: normalItems.length > 0 ? normalItems : dedupeMarkets(fulfilled),
      liveItems: sortedLive,
    };
  });
}

export function PredictScreen() {
  const [category, setCategory] = useState<MarketCategory>('Live');
  const [searchQuery, setSearchQuery] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<MarketsState>({
    items: [],
    liveItems: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    const trimmed = searchQuery.trim();
    const timer = setTimeout(() => {
      if (trimmed) {
        searchJupiterMarkets(trimmed)
          .then((fetched) => {
            if (!active) return;
            setState((prev) => ({
              items: fetched,
              liveItems: prev.liveItems,
              loading: false,
              error: null,
            }));
          })
          .catch((err: unknown) => {
            const message =
              err instanceof Error ? err.message : 'Unable to load Jupiter prediction markets.';
            console.error('[predict] Failed to search Jupiter markets:', err);
            if (!active) return;
            setState((prev) => ({ ...prev, loading: false, error: message }));
          });
        return;
      }

      fetchCategoryMarkets(category)
        .then(({ items, liveItems }) => {
          if (!active) return;
          setState({
            items,
            liveItems,
            loading: false,
            error: null,
          });
        })
        .catch((err: unknown) => {
          const message =
            err instanceof Error ? err.message : 'Unable to load Jupiter prediction markets.';
          console.error('[predict] Failed to load Jupiter markets:', err);
          if (!active) return;
          setState((prev) => ({ ...prev, loading: false, error: message }));
        });
    }, trimmed ? 300 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, reloadTick, searchQuery]);

  const loadMarkets = useCallback(async () => {
    setReloadTick((t) => t + 1);
  }, []);

  const { refreshing, onRefresh } = usePullToRefresh(loadMarkets);

  const handleSeeAllLive = useCallback(() => {
    setCategory('Live');
  }, []);

  const featured = useMemo(
    () => state.liveItems.slice(0, 12),
    [state.liveItems],
  );

  const markets = state.items;

  const header = useMemo(
    () => (
      <View style={styles.header}>
        <View style={styles.search}>
          <Search width={19} height={19} color={palette.textTertiary} strokeWidth={1.8} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search live Jupiter markets…"
            placeholderTextColor={palette.textTertiary}
            style={styles.searchInput}
            selectionColor={palette.primary}
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearchQuery('')}
            >
              <Xmark width={17} height={17} color={palette.textTertiary} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <CategoryTabs
          categories={MARKET_CATEGORIES}
          active={category}
          onChange={setCategory}
        />

        {state.error ? (
          <View style={styles.errorBanner}>
            <AppText variant="caption" color="danger" style={styles.errorText}>
              {state.error}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading Jupiter markets"
              onPress={() => void loadMarkets()}
              style={styles.retryBtn}
            >
              <AppText variant="caption" color="white">
                Retry
              </AppText>
            </Pressable>
          </View>
        ) : null}

        {featured.length > 0 ? (
          <>
            <View style={styles.sectionHead}>
              <View style={styles.sectionTitleRow}>
                <AppText variant="subtitle">Live now</AppText>
                <View style={styles.counter}>
                  <AppText style={styles.counterText}>{featured.length}</AppText>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See all live markets"
                onPress={handleSeeAllLive}
              >
                <AppText variant="caption" color="textTertiary">
                  See all
                </AppText>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredList}
              style={styles.featuredRail}
            >
              {featured.map((item) => (
                <LiveMarketCard key={item.id} market={item} />
              ))}
            </ScrollView>
          </>
        ) : null}

        <View style={styles.trendingHead}>
          <View style={styles.trendingCopy}>
            <AppText variant="subtitle">Trending markets</AppText>
          </View>
        </View>
      </View>
    ),
    [category, featured, handleSeeAllLive, loadMarkets, searchQuery, state.error],
  );

  const emptyComponent = useMemo(() => {
    if (state.loading) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator color={palette.primary} />
          <AppText variant="caption" color="textSecondary">
            Loading Jupiter prediction markets…
          </AppText>
        </View>
      );
    }

    if (state.error) {
      return (
        <View style={styles.empty}>
          <AppText variant="heading">Couldn&apos;t load markets</AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {state.error}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry"
            onPress={() => void loadMarkets()}
            style={styles.retryBtnLarge}
          >
            <AppText variant="label" color="white">
              Try again
            </AppText>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.empty}>
        <AppText variant="heading">Quiet in {category}.</AppText>
        <AppText variant="body" color="textSecondary" align="center">
          New markets open all day. Check back soon or explore another category.
        </AppText>
      </View>
    );
  }, [category, loadMarkets, state.error, state.loading]);

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <FlashList
        data={markets}
        keyExtractor={keyExtractor}
        renderItem={renderMarketItem}
        ListHeaderComponent={header}
        ItemSeparatorComponent={ItemSeparator}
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
        ListEmptyComponent={emptyComponent}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 128,
  },
  header: {
    gap: 22,
    paddingTop: 14,
    paddingBottom: 14,
  },
  search: {
    height: 48,
    borderRadius: 17,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: palette.white,
    padding: 0,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  errorText: {
    flex: 1,
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  retryBtnLarge: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.primary,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counter: {
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textSecondary,
  },
  featuredRail: {
    marginHorizontal: -16,
  },
  featuredList: {
    paddingHorizontal: 16,
    gap: 14,
    paddingBottom: 4,
  },
  trendingHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  trendingCopy: {
    gap: 4,
  },
  separator: {
    height: 16,
  },
  empty: {
    paddingVertical: 40,
    paddingHorizontal: 28,
    alignItems: 'center',
    gap: 8,
  },
});

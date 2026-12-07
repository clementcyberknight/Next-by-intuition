import { FlashList } from '@shopify/flash-list';
import { Search } from 'iconoir-react-native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { CategoryTabs } from '@/features/predict/components/CategoryTabs';
import { LiveMarketCard } from '@/features/predict/components/LiveMarketCard';
import { MarketCard } from '@/features/predict/components/MarketCard';
import {
  FEATURED_MARKET_IDS,
  MARKET_CATEGORIES,
  MARKETS,
  getFeaturedMarkets,
} from '@/features/predict/data/markets';
import type { MarketCategory } from '@/features/predict/domain/types';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';

export function PredictScreen() {
  const { showToast } = useToast();
  const [category, setCategory] = useState<MarketCategory>('Live');
  const { refreshing, onRefresh } = usePullToRefresh();

  const featured = useMemo(() => getFeaturedMarkets(), []);
  const markets = useMemo(() => {
    const withoutFeatured = MARKETS.filter(
      (market) => !FEATURED_MARKET_IDS.includes(market.id)
    );
    if (category === 'Live') return withoutFeatured;
    return MARKETS.filter((market) => market.category === category);
  }, [category]);

  const header = (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search markets"
        onPress={() => showToast('Search markets, people, tickers')}
        style={styles.search}
      >
        <Search width={19} height={19} color={palette.textTertiary} strokeWidth={1.8} />
        <AppText variant="body" color="textTertiary" style={styles.searchText}>
          Search markets, people, tickers
        </AppText>
      </Pressable>

      <CategoryTabs
        categories={MARKET_CATEGORIES}
        active={category}
        onChange={setCategory}
      />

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
          onPress={() => setCategory('Live')}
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

      <View style={styles.trendingHead}>
        <View style={styles.trendingCopy}>
          <AppText variant="subtitle">Trending markets</AppText>
        </View>
      </View>
    </View>
  );

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <FlashList
        data={markets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MarketCard market={item} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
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
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText variant="heading">Quiet in {category}.</AppText>
            <AppText variant="body" color="textSecondary" align="center">
              New markets open all day. Check back soon or explore another category.
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <AppText style={styles.footerText}>Odds move. Intuition compounds.</AppText>
          </View>
        }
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
  searchText: {
    flex: 1,
    fontSize: 13,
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
  footer: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 8,
  },
  footerText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
    color: palette.textFaint,
  },
});

import { FlashList } from '@shopify/flash-list';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { TraderRow } from '@/features/leaderboard/components/TraderRow';
import { TraderSheet } from '@/features/leaderboard/components/TraderSheet';
import { YourRankCard } from '@/features/leaderboard/components/YourRankCard';
import type {
  LeaderboardPeriod,
  LeaderboardScope,
  Trader,
} from '@/features/leaderboard/domain/types';
import { fetchJupiterLeaderboard } from '@/services/api/jupiterApi';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: '24H', label: '24h' },
  { value: '7D', label: '7d' },
  { value: '30D', label: '30d' },
];

type LeaderboardState = {
  items: Trader[];
  loading: boolean;
  error: string | null;
};

const keyExtractor = (item: Trader) => item.id;

function toJupiterPeriod(period: LeaderboardPeriod): 'weekly' | 'monthly' | 'all_time' {
  if (period === '30D') return 'monthly';
  return 'weekly';
}

export function LeaderboardScreen() {
  const { showToast } = useToast();
  const { address, copiedTraders } = useWallet();
  const [scope, setScope] = useState<LeaderboardScope>('Global');
  const [period, setPeriod] = useState<LeaderboardPeriod>('7D');
  const [unit, setUnit] = useState<'$' | '%'>('$');
  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<LeaderboardState>({
    items: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    const jupPeriod = toJupiterPeriod(period);

    fetchJupiterLeaderboard({ period: jupPeriod, limit: 50, metric: 'pnl' })
      .then((items) => {
        if (!active) return;
        setState({ items, loading: false, error: null });
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Unable to load Jupiter leaderboard.';
        console.error('[leaderboard] Failed to load Jupiter leaderboard:', err);
        if (!active) return;
        setState((prev) => ({ items: prev.items, loading: false, error: message }));
      });

    return () => {
      active = false;
    };
  }, [period, reloadTick]);

  const handleRefresh = useCallback(async () => {
    setReloadTick((t) => t + 1);
  }, []);

  const { refreshing, onRefresh } = usePullToRefresh(handleRefresh);

  const data = useMemo(() => {
    if (scope === 'Friends') {
      return state.items.filter((trader) => copiedTraders.includes(trader.id));
    }
    return state.items;
  }, [copiedTraders, scope, state.items]);

  const yourEntry = useMemo(
    () => state.items.find((t) => t.id === address) ?? null,
    [address, state.items],
  );

  const handleCloseSheet = useCallback(() => setSelectedTrader(null), []);

  const renderItem = useCallback(
    ({ item }: { item: Trader }) => (
      <TraderRow
        trader={item}
        period={period}
        unit={unit}
        onPress={() => setSelectedTrader(item)}
      />
    ),
    [period, unit],
  );

  const header = useMemo(
    () => (
      <View>
        <YourRankCard
          pnl={yourEntry?.pnl ?? 0}
          percent={yourEntry?.percent ?? 0}
          unit={unit}
          rank={yourEntry?.rank ?? 0}
          onPress={() =>
            showToast(
              yourEntry
                ? `You are #${yourEntry.rank} on Jupiter Prediction`
                : 'Place a prediction to appear on the leaderboard',
            )
          }
        />

        {state.error ? (
          <View style={styles.errorBanner}>
            <AppText variant="caption" color="danger" style={styles.errorText}>
              {state.error}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry leaderboard"
              onPress={() => setReloadTick((t) => t + 1)}
              style={styles.retryBtn}
            >
              <AppText variant="caption" color="white">
                Retry
              </AppText>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.controlsRow}>
          <AppText style={styles.sectionTitle}>Top traders</AppText>

          <View style={styles.controlsRight}>
            <View style={styles.periodRow}>
              {PERIODS.map((item) => {
                const active = period === item.value;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setPeriod(item.value)}
                    style={[styles.periodPill, active && styles.periodPillActive]}
                  >
                    <AppText style={[styles.periodText, active && styles.periodTextActive]}>
                      {item.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.controlsDivider} />

            <View style={styles.unitToggle}>
              {(['%', '$'] as const).map((option) => {
                const active = unit === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={
                      option === '$' ? 'Show dollar returns' : 'Show percentage returns'
                    }
                    onPress={() => setUnit(option)}
                    style={[styles.unitButton, active && styles.unitButtonActive]}
                  >
                    <AppText style={[styles.unitText, active && styles.unitTextActive]}>
                      {option}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    ),
    [period, showToast, state.error, unit, yourEntry],
  );

  const emptyComponent = useMemo(() => {
    if (state.loading) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator color={palette.primary} />
          <AppText variant="caption" color="textSecondary">
            Loading Jupiter leaderboard…
          </AppText>
        </View>
      );
    }
    return (
      <View style={styles.empty}>
        <AppText variant="heading">
          {scope === 'Friends' ? 'No followed traders ranked yet' : 'No traders found'}
        </AppText>
        <AppText variant="body" color="textSecondary" align="center">
          {state.error ?? 'Pull down to refresh the live Jupiter leaderboard.'}
        </AppText>
      </View>
    );
  }, [scope, state.error, state.loading]);

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <View style={styles.topTabs}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: scope === 'Friends' }}
          onPress={() => setScope('Friends')}
          style={[styles.topTab, scope === 'Friends' && styles.topTabActive]}
        >
          <AppText
            style={[styles.topTabLabel, scope === 'Friends' && styles.topTabLabelActive]}
          >
            Following ({copiedTraders.length})
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: scope === 'Global' }}
          onPress={() => setScope('Global')}
          style={[styles.topTab, scope === 'Global' && styles.topTabActive]}
        >
          <AppText
            style={[styles.topTabLabel, scope === 'Global' && styles.topTabLabelActive]}
          >
            Leaderboard
          </AppText>
        </Pressable>
      </View>

      <FlashList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyComponent}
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
      />

      <TraderSheet trader={selectedTrader} onClose={handleCloseSheet} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  topTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 6,
  },
  topTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  topTabActive: {
    borderBottomColor: palette.primary,
  },
  topTabLabel: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: 'rgba(255, 255, 255, 0.45)',
  },
  topTabLabelActive: {
    fontFamily: Fonts.semibold,
    color: palette.white,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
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
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: palette.white,
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  periodPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  periodPillActive: {
    backgroundColor: '#2A2A2A',
  },
  periodText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: 'rgba(255, 255, 255, 0.42)',
  },
  periodTextActive: {
    color: palette.white,
  },
  controlsDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  unitToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#202020',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 2,
  },
  unitButton: {
    width: 26,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitButtonActive: {
    backgroundColor: '#2E2E2E',
  },
  unitText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: 'rgba(255, 255, 255, 0.42)',
  },
  unitTextActive: {
    color: palette.white,
  },
  empty: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
});

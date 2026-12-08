import { FlashList } from '@shopify/flash-list';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { SegmentedControl } from '@/design/components/SegmentedControl';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { ActivityRow } from '@/features/wallet/components/ActivityRow';
import type { WalletActivity } from '@/features/wallet/domain/walletTypes';
import { fetchJupiterHistory } from '@/services/api/jupiterApi';
import { fetchWalletTxHistory } from '@/services/api/tokenInfoApi';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useWallet } from '@/shared/providers/WalletProvider';

type HistoryFilter = 'All' | 'Predictions' | 'Rewards' | 'Withdrawals';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Predictions', label: 'Predictions' },
  { value: 'Rewards', label: 'Rewards' },
  { value: 'Withdrawals', label: 'Withdrawals' },
];

type HistoryState = {
  items: WalletActivity[];
  loading: boolean;
  error: string | null;
};

type HistoryItem =
  | { type: 'section'; id: string; label: string }
  | { type: 'activity'; id: string; activity: WalletActivity };

const keyExtractor = (item: HistoryItem) => item.id;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Otaku-style date buckets: Today, Yesterday, then a calendar date. */
function sectionLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const days = Math.round(
    (startOfDay(new Date()) - startOfDay(date)) / 86_400_000,
  );
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

function buildItems(items: WalletActivity[]): HistoryItem[] {
  const rows: HistoryItem[] = [];
  let currentLabel: string | null = null;
  for (const activity of items) {
    const label = sectionLabel(activity.createdAt);
    if (label !== currentLabel) {
      rows.push({ type: 'section', id: `section-${label}`, label });
      currentLabel = label;
    }
    rows.push({ type: 'activity', id: activity.id, activity });
  }
  return rows;
}

function matchesFilter(activity: WalletActivity, filter: HistoryFilter) {
  if (filter === 'All') return true;
  if (filter === 'Predictions') {
    return activity.kind === 'prediction' || activity.kind === 'copy';
  }
  if (filter === 'Rewards') return activity.kind === 'reward' || activity.kind === 'deposit';
  return activity.kind === 'withdraw';
}

function humanizeType(type: string): string {
  const words = type.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function mapHeliusTx(tx: unknown, idx: number): WalletActivity {
  const row = typeof tx === 'object' && tx !== null ? (tx as Record<string, unknown>) : {};
  const sig = String(row.signature ?? `tx-${idx}`);
  const type = String(row.type ?? 'TRANSFER');
  const desc =
    typeof row.description === 'string' && row.description.length > 0
      ? row.description
      : `${humanizeType(type)} · ${sig.slice(0, 8)}…`;
  const ts = Number(row.timestamp ?? 0);
  return {
    id: sig,
    kind: type.includes('SWAP') ? 'prediction' : 'deposit',
    title: humanizeType(type),
    subtitle: desc,
    amount: 0,
    createdAt: ts > 0 ? ts * 1000 : Date.now(),
  };
}

const renderHistoryItem = ({ item }: { item: HistoryItem }) =>
  item.type === 'section' ? (
    <AppText style={styles.sectionLabel}>{item.label}</AppText>
  ) : (
    <ActivityRow activity={item.activity} />
  );

export function HistoryScreen() {
  const { address } = useWallet();
  const [filter, setFilter] = useState<HistoryFilter>('All');
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<HistoryState>({
    items: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!address) return;
    let active = true;

    Promise.allSettled([
      fetchJupiterHistory(address),
      fetchWalletTxHistory(address, 20),
    ]).then(([jupRes, heliusRes]) => {
      if (!active) return;
      const errors: string[] = [];
      const merged: WalletActivity[] = [];

      if (jupRes.status === 'fulfilled') {
        merged.push(...jupRes.value);
      } else {
        console.error('[history] Jupiter history error:', jupRes.reason);
        errors.push(
          jupRes.reason instanceof Error ? jupRes.reason.message : 'Jupiter history failed',
        );
      }

      if (heliusRes.status === 'fulfilled') {
        merged.push(...heliusRes.value.map(mapHeliusTx));
      } else {
        console.error('[history] Helius history error:', heliusRes.reason);
        errors.push(
          heliusRes.reason instanceof Error ? heliusRes.reason.message : 'Solana history failed',
        );
      }

      merged.sort((a, b) => b.createdAt - a.createdAt);
      setState({
        items: merged,
        loading: false,
        error: errors.length > 0 ? errors.join(' · ') : null,
      });
    });

    return () => {
      active = false;
    };
  }, [address, reloadTick]);

  const handleRefresh = useCallback(async () => {
    setReloadTick((t) => t + 1);
  }, []);

  const { refreshing, onRefresh } = usePullToRefresh(handleRefresh);

  const items = useMemo(
    () => buildItems(state.items.filter((activity) => matchesFilter(activity, filter))),
    [filter, state.items],
  );

  const header = useMemo(
    () => (
      <View style={styles.header}>
        {state.error ? (
          <View style={styles.errorBanner}>
            <AppText variant="caption" color="danger" style={styles.errorText}>
              {state.error}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry history"
              onPress={() => setReloadTick((t) => t + 1)}
              style={styles.retryBtn}
            >
              <AppText variant="caption" color="white">
                Retry
              </AppText>
            </Pressable>
          </View>
        ) : null}

        <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} compact />
      </View>
    ),
    [filter, state.error],
  );

  const emptyComponent = useMemo(() => {
    if (state.loading) {
      return (
        <View style={styles.empty}>
          <ActivityIndicator color={palette.primary} />
        </View>
      );
    }
    return (
      <View style={styles.empty}>
        <AppText variant="body" color="textSecondary" align="center">
          No activity yet.
        </AppText>
      </View>
    );
  }, [state.loading]);

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="History" />
      <FlashList
        data={items}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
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
        renderItem={renderHistoryItem}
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
    paddingBottom: 40,
  },
  header: {
    gap: 14,
    paddingTop: 6,
    paddingBottom: 2,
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
  sectionLabel: {
    paddingTop: 18,
    paddingBottom: 6,
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: 'rgba(255, 255, 255, 0.44)',
  },
  empty: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
});

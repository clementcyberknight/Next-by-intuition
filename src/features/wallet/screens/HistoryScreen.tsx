import { FlashList } from '@shopify/flash-list';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { SegmentedControl } from '@/design/components/SegmentedControl';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { ActivityRow } from '@/features/wallet/components/ActivityRow';
import type { WalletActivity } from '@/features/wallet/domain/walletTypes';
import { useWallet } from '@/shared/providers/WalletProvider';

type HistoryFilter = 'All' | 'Predictions' | 'Rewards' | 'Withdrawals';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Predictions', label: 'Predictions' },
  { value: 'Rewards', label: 'Rewards' },
  { value: 'Withdrawals', label: 'Withdrawals' },
];

function matchesFilter(activity: WalletActivity, filter: HistoryFilter) {
  if (filter === 'All') return true;
  if (filter === 'Predictions') {
    return activity.kind === 'prediction' || activity.kind === 'copy';
  }
  if (filter === 'Rewards') return activity.kind === 'reward' || activity.kind === 'deposit';
  return activity.kind === 'withdraw';
}

export function HistoryScreen() {
  const { activities } = useWallet();
  const [filter, setFilter] = useState<HistoryFilter>('All');
  const rows = activities.filter((activity) => matchesFilter(activity, filter));

  const header = (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <AppText style={styles.eyebrow}>WALLET ACTIVITY</AppText>
        <AppText variant="displayMedium">History</AppText>
        <AppText variant="body" color="textSecondary">
          Every prediction, reward, and transfer in one place.
        </AppText>
      </View>

      <View style={styles.filters}>
        <SegmentedControl
          options={FILTERS}
          value={filter}
          onChange={setFilter}
          compact
        />
      </View>

      <View style={styles.sectionRow}>
        <AppText variant="labelSmall" color="textTertiary">
          {rows.length} {rows.length === 1 ? 'EVENT' : 'EVENTS'}
        </AppText>
        <AppText variant="labelSmall" color="textTertiary">
          LATEST FIRST
        </AppText>
      </View>
    </View>
  );

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="Activity" subtitle="Wallet" />
      <FlashList
        data={rows}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <ActivityRow activity={item} />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText variant="heading">No activity yet.</AppText>
            <AppText variant="body" color="textSecondary" align="center">
              Your wallet history will appear here.
            </AppText>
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
    paddingBottom: 36,
  },
  header: {
    paddingTop: 2,
    paddingBottom: 8,
    gap: 14,
  },
  titleBlock: {
    gap: 3,
  },
  eyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1,
    color: palette.primaryLight,
  },
  filters: {
    alignItems: 'flex-start',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  row: {
    paddingHorizontal: 2,
  },
  empty: {
    paddingTop: 48,
    alignItems: 'center',
    gap: 6,
  },
});

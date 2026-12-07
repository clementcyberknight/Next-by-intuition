import { FlashList } from '@shopify/flash-list';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { TraderRow } from '@/features/leaderboard/components/TraderRow';
import { TraderSheet } from '@/features/leaderboard/components/TraderSheet';
import { YourRankCard } from '@/features/leaderboard/components/YourRankCard';
import { TRADERS } from '@/features/leaderboard/data/traders';
import type {
  LeaderboardPeriod,
  LeaderboardScope,
  Trader,
} from '@/features/leaderboard/domain/types';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: '24H', label: '24h' },
  { value: '7D', label: '7d' },
  { value: '30D', label: '30d' },
];

export function LeaderboardScreen() {
  const { showToast } = useToast();
  const [scope, setScope] = useState<LeaderboardScope>('Global');
  const [period, setPeriod] = useState<LeaderboardPeriod>('24H');
  const [unit, setUnit] = useState<'$' | '%'>('$');
  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const { refreshing, onRefresh } = usePullToRefresh();

  const data = useMemo(
    () => (scope === 'Friends' ? TRADERS.slice(0, 7) : TRADERS),
    [scope]
  );

  const header = (
    <View>
      <YourRankCard
        pnl={22_880}
        percent={24.6}
        unit={unit}
        rank={67}
        onPress={() => showToast('You are #67 on the leaderboard')}
      />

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
  );

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      {/* Top 2-column tab bar */}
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
            Friends (453)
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
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TraderRow
            trader={item}
            period={period}
            unit={unit}
            onPress={() => setSelectedTrader(item)}
          />
        )}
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
      />

      <TraderSheet trader={selectedTrader} onClose={() => setSelectedTrader(null)} />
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
});

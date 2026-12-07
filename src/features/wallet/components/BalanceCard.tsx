import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Sparkline } from '@/design/components/Sparkline';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { PaperSummary } from '@/features/wallet/domain/walletTypes';
import { formatPercent, formatUsd } from '@/shared/utils/format';

const BALANCE_HISTORY = [
  9_120, 9_340, 9_280, 9_640, 9_980, 9_870, 10_420, 10_280, 10_860, 11_240, 11_040, 11_620,
  11_980, 11_840, 12_280, 12_480,
];

/**
 * The Otaku Seeker wallet balance card, retuned for the blue identity:
 * one large balance, a quiet percentage, a line chart, and the small
 * directional tick used by the original wallet.
 */
export function BalanceCard({ summary }: { summary: PaperSummary }) {
  const positive = summary.totalReturnPercent >= 0;
  const changeColor = positive ? '#27C840' : '#FF4B4B';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <AppText style={styles.balanceText} numberOfLines={1}>
          {formatUsd(summary.totalValue)}
        </AppText>
        <AppText style={[styles.changeBadge, { color: changeColor }]}>
          {formatPercent(summary.totalReturnPercent, { sign: true })}
        </AppText>
      </View>

      <View style={styles.chartContainer}>
        <Sparkline
          data={BALANCE_HISTORY}
          color="rgba(255, 255, 255, 0.40)"
          height={36}
          strokeWidth={2.2}
          fill={false}
        />
      </View>

      <View style={[styles.indicatorBadge, { backgroundColor: changeColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 164,
    borderRadius: 30,
    backgroundColor: '#202020',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  balanceText: {
    flex: 1,
    fontFamily: Fonts.displayRegular,
    fontSize: 42,
    lineHeight: 50,
    letterSpacing: -0.5,
    color: palette.white,
  },
  changeBadge: {
    fontFamily: Fonts.displayRegular,
    fontSize: 15,
    lineHeight: 18,
  },
  chartContainer: {
    height: 36,
    justifyContent: 'center',
    width: '100%',
    alignSelf: 'stretch',
  },
  indicatorBadge: {
    width: 31,
    height: 5,
    borderRadius: 3,
  },
});

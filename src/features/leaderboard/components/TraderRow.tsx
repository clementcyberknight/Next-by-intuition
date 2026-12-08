import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Trader } from '@/features/leaderboard/domain/types';
import { formatPercent, formatUsd } from '@/shared/utils/format';

type TraderRowProps = {
  trader: Trader;
  unit: '$' | '%';
  onPress: () => void;
};

const MEDAL_COLORS: Record<number, { bg: string; ribbon: string; text: string }> = {
  1: { bg: '#F5C542', ribbon: '#C9951B', text: '#1A1A1A' },
  2: { bg: '#C4CAD4', ribbon: '#8C94A3', text: '#1A1A1A' },
  3: { bg: '#D4844A', ribbon: '#9E5A28', text: '#1A1A1A' },
};

function RankMedal({ rank }: { rank: number }) {
  const medal = MEDAL_COLORS[rank];
  if (!medal) {
    return <AppText style={styles.rankText}>{rank}.</AppText>;
  }

  return (
    <View style={styles.medalWrap}>
      <View style={[styles.medalCircle, { backgroundColor: medal.bg }]}>
        <AppText style={[styles.medalText, { color: medal.text }]}>{rank}</AppText>
      </View>
      <View style={styles.ribbonRow}>
        <View style={[styles.ribbonTail, { backgroundColor: medal.ribbon }]} />
        <View style={[styles.ribbonTail, { backgroundColor: medal.ribbon }]} />
      </View>
    </View>
  );
}

export function TraderRow({ trader, unit, onPress }: TraderRowProps) {
  const isNegative = unit === '$' ? trader.pnl < 0 : trader.percent < 0;
  const formattedPnl =
    unit === '$'
      ? `${trader.pnl < 0 ? '-' : '+'}${formatUsd(Math.abs(trader.pnl), { compact: true })}`
      : formatPercent(trader.percent, { sign: true });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${trader.name}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rankCol}>
        <RankMedal rank={trader.rank} />
      </View>

      <Avatar source={trader.avatar} size={46} ring="none" />

      <View style={styles.identity}>
        <AppText style={styles.name} numberOfLines={1}>
          {trader.name}
        </AppText>
        <AppText style={styles.handle} numberOfLines={1}>
          {trader.trades} {trader.trades === 1 ? 'trade' : 'trades'} · {trader.winRate}% win
        </AppText>
      </View>

      <View style={styles.rightCol}>
        <AppText
          style={[
            styles.pnl,
            { color: isNegative ? palette.red : palette.green },
          ]}
        >
          {formattedPnl}
        </AppText>
        <AppText style={styles.volume} numberOfLines={1}>
          {formatUsd(trader.volume, { compact: true })} vol
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  pressed: {
    opacity: 0.72,
  },
  rankCol: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 20,
    color: palette.textSecondary,
  },
  medalWrap: {
    alignItems: 'center',
  },
  medalCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalText: {
    fontFamily: Fonts.displayBold,
    fontSize: 12,
    lineHeight: 14,
  },
  ribbonRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: -2,
  },
  ribbonTail: {
    width: 4,
    height: 6,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  handle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textTertiary,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  pnl: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 20,
  },
  volume: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textTertiary,
  },
});

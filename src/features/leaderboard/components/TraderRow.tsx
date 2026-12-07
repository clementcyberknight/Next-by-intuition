import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { LeaderboardPeriod, Trader } from '@/features/leaderboard/domain/types';
import { formatPercent, formatUsd } from '@/shared/utils/format';

type TraderRowProps = {
  trader: Trader;
  period: LeaderboardPeriod;
  unit: '$' | '%';
  onPress: () => void;
};

const MEDAL_COLORS: Record<number, { bg: string; ribbon: string; text: string }> = {
  1: { bg: '#F5C542', ribbon: '#C9951B', text: '#1A1A1A' },
  2: { bg: '#C4CAD4', ribbon: '#8C94A3', text: '#1A1A1A' },
  3: { bg: '#D4844A', ribbon: '#9E5A28', text: '#1A1A1A' },
};

const BADGE_PALETTES = [
  ['#F7931A', '#27C840', '#0052FF'],
  ['#F7931A', '#14F195', '#5B8CFF'],
  ['#627EEA', '#F5C542', '#9B8CFF'],
  ['#9B8CFF', '#14F195', '#F7931A'],
];

const BADGE_GLYPHS = [
  ['B', 'S', 'E'],
  ['B', 'S', 'U'],
  ['E', 'A', 'S'],
  ['S', 'B', 'M'],
];

function periodMultiplier(period: LeaderboardPeriod) {
  if (period === '7D') return 4.8;
  if (period === '30D') return 12.6;
  return 1;
}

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

export function TraderRow({ trader, period, unit, onPress }: TraderRowProps) {
  const multiplier = periodMultiplier(period);
  const colors = BADGE_PALETTES[(trader.rank - 1) % BADGE_PALETTES.length];
  const glyphs = BADGE_GLYPHS[(trader.rank - 1) % BADGE_GLYPHS.length];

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
          @{trader.handle}
        </AppText>
      </View>

      <View style={styles.rightCol}>
        <AppText style={styles.pnl}>
          {unit === '$'
            ? `+${formatUsd(trader.pnl * multiplier, { compact: true })}`
            : formatPercent(trader.percent * multiplier, { sign: true })}
        </AppText>

        <View style={styles.tokenStack}>
          {colors.map((bg, idx) => (
            <View
              key={`${trader.id}-badge-${idx}`}
              style={[
                styles.tokenCircle,
                { backgroundColor: bg, marginLeft: idx === 0 ? 0 : -5 },
              ]}
            >
              <AppText style={styles.tokenGlyph}>{glyphs[idx]}</AppText>
            </View>
          ))}
          <View style={styles.moreBadge}>
            <AppText style={styles.moreText}>5+</AppText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rankCol: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: Fonts.displayRegular,
    fontSize: 14,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.42)',
    textAlign: 'center',
  },
  medalWrap: {
    alignItems: 'center',
  },
  medalCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  medalText: {
    fontFamily: Fonts.displayBold,
    fontSize: 11,
    lineHeight: 13,
  },
  ribbonRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: -3,
  },
  ribbonTail: {
    width: 4,
    height: 6,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
  },
  identity: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  handle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    color: 'rgba(255, 255, 255, 0.42)',
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 5,
    flexShrink: 0,
  },
  pnl: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: '#27C840',
  },
  tokenStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tokenCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenGlyph: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    lineHeight: 10,
    color: palette.white,
  },
  moreBadge: {
    height: 18,
    minWidth: 20,
    borderRadius: 9,
    paddingHorizontal: 4,
    marginLeft: -4,
    backgroundColor: '#2A2A2A',
    borderWidth: 1.5,
    borderColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 8,
    lineHeight: 10,
    color: 'rgba(255, 255, 255, 0.65)',
  },
  pressed: {
    opacity: 0.78,
  },
});

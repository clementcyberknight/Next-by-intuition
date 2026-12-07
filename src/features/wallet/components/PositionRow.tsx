import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { PaperPosition } from '@/features/wallet/domain/walletTypes';
import { formatPercent, formatUsd } from '@/shared/utils/format';

const GLYPHS = {
  bitcoin: { glyph: 'btc' as const, accent: '#F7931A' },
  politics: { glyph: 'fed' as const, accent: '#5B8CFF' },
  crypto: { glyph: 'sol' as const, accent: '#0052FF' },
  sports: { glyph: 'cs' as const, accent: '#FFB547' },
};

export function PositionRow({
  position,
  onPress,
}: {
  position: PaperPosition;
  onPress: () => void;
}) {
  const glyph = GLYPHS[position.icon ?? 'politics'];
  const currentValue = position.shares * (position.currentPrice / 100);
  const profit = currentValue - position.amount;
  const positive = profit >= 0;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${position.marketTitle}, ${position.outcome}`}
      style={styles.container}
    >
      <View style={styles.iconContainer}>
        <MarketGlyph glyph={glyph.glyph} accent={glyph.accent} size={40} />
      </View>

      <View style={styles.middleColumn}>
        <View style={styles.titleRow}>
          <AppText style={styles.name} numberOfLines={1}>
            {position.marketTitle}
          </AppText>
        </View>
        <View style={styles.metaRow}>
          <AppText style={styles.timeframe}>{position.side}</AppText>
          <AppText style={styles.outcome} numberOfLines={1}>
            {position.outcome} · {position.currentPrice}%
          </AppText>
        </View>
      </View>

      <View style={styles.rightColumn}>
        <AppText style={styles.balanceText} numberOfLines={1}>
          {formatUsd(currentValue)}
        </AppText>
        <AppText
          style={[
            styles.pnl,
            { color: positive ? palette.green : palette.red },
          ]}
        >
          {formatPercent((profit / position.amount) * 100, { sign: true })}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middleColumn: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexShrink: 1,
  },
  name: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: palette.white,
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeframe: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: palette.white,
  },
  outcome: {
    flexShrink: 1,
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: 'rgba(255,255,255,0.40)',
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  balanceText: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: palette.white,
  },
  pnl: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
  },
});

import { FlashList } from '@shopify/flash-list';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { ChainDot } from '@/design/components/MarketGlyph';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import { CRYPTO_MOVERS } from '@/features/predict/data/markets';
import type { CryptoMover } from '@/features/predict/domain/types';

export function CryptoMovers() {
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <AppText variant="subtitle">Crypto movers</AppText>
        <AppText variant="caption" color="textTertiary">
          24h
        </AppText>
      </View>

      <FlashList
        horizontal
        data={CRYPTO_MOVERS}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <MoverChip mover={item} />}
      />
    </View>
  );
}

function MoverChip({ mover }: { mover: CryptoMover }) {
  return (
    <View style={styles.chip}>
      <View style={[styles.token, { backgroundColor: `${mover.color}22` }]}>
        <AppText style={[styles.tokenLetter, { color: mover.color }]}>
          {mover.symbol.slice(0, 1)}
        </AppText>
        <ChainDot chain={mover.chain} />
      </View>
      <View style={styles.copy}>
        <AppText style={styles.symbol} numberOfLines={1}>
          {mover.symbol}
        </AppText>
        <AppText style={[styles.change, { color: palette.green }]}>
          +{mover.change.toFixed(2)}%
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  list: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    width: 148,
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
  },
  token: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenLetter: {
    fontFamily: Fonts.displayBold,
    fontSize: 14,
    lineHeight: 17,
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  symbol: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    color: palette.white,
  },
  change: {
    fontFamily: Fonts.displayMedium,
    fontSize: 11,
    lineHeight: 14,
  },
});

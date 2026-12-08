import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { TokenIcon } from '@/features/wallet/components/TokenIcon';
import type { WalletToken } from '@/features/wallet/data/tokens';
import { formatMarketCap, formatPercent, formatUsd } from '@/shared/utils/format';

export function TokenRow({
  token,
  onPress,
}: {
  token: WalletToken;
  onPress: () => void;
}) {
  const neutral = token.change === 0;
  const positive = token.change > 0;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${token.name}, ${formatUsd(token.value)}`}
      style={styles.container}
    >
      <View style={styles.iconContainer}>
        {token.logoUrl ? (
          <Image
            source={{ uri: token.logoUrl }}
            style={styles.logoImage}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <TokenIcon glyph={token.glyph ?? 'sol'} color={token.color} size={44} />
        )}
      </View>

      <View style={styles.middleColumn}>
        <View style={styles.titleRow}>
          <AppText style={styles.tokenName} numberOfLines={1}>
            {token.name}
          </AppText>
          <AppText style={styles.ticker} numberOfLines={1}>
            {token.symbol}
          </AppText>
        </View>

        <View style={styles.metaRow}>
          <AppText style={styles.timeframe}>{token.timeframe}</AppText>
          <AppText
            style={[
              styles.changePercent,
              {
                color: neutral
                  ? palette.textTertiary
                  : positive
                    ? '#27C840'
                    : '#FF4B4B',
              },
            ]}
          >
            {formatPercent(token.change, { sign: true })}
          </AppText>
        </View>
      </View>

      <View style={styles.rightColumn}>
        <AppText style={styles.balanceText} numberOfLines={1}>
          {formatUsd(token.value)}
        </AppText>
        {token.marketCap > 0 ? (
          <View style={styles.mcapRow}>
            <AppText style={styles.mcapLabel}>MCAP</AppText>
            <AppText style={styles.mcapValue}>{formatMarketCap(token.marketCap)}</AppText>
          </View>
        ) : (
          <AppText style={styles.amountSubtext} numberOfLines={1}>
            {token.amount >= 1 ? token.amount.toFixed(2) : token.amount.toFixed(4)} {token.symbol}
          </AppText>
        )}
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
  logoImage: {
    width: 44,
    height: 44,
    borderRadius: 14,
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
  tokenName: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: palette.white,
    flexShrink: 1,
  },
  ticker: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.40)',
    flexShrink: 0,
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
  changePercent: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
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
  mcapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mcapLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: '#FEBC2F',
  },
  mcapValue: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: '#FEBC2F',
  },
  amountSubtext: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: palette.textTertiary,
  },
});

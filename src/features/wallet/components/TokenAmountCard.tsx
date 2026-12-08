import { InfoCircle, NavArrowRight, RefreshDouble } from 'iconoir-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { TokenIcon } from '@/features/wallet/components/TokenIcon';
import type { TradeToken } from '@/features/wallet/data/tradeTokens';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type TokenAmountCardProps = {
  token: TradeToken;
  amount: string;
  dollarAmount: string;
  onChangeAmount?: (text: string) => void;
  onPressTokenSelect?: () => void;
  onPressDollarToggle?: () => void;
  isEditable?: boolean;
  showFeeInfo?: boolean;
  feeText?: string;
};

/** The big 137px amount card used by both Send and Swap. */
export const TokenAmountCard = memo(function TokenAmountCard({
  token,
  amount,
  dollarAmount,
  onChangeAmount,
  onPressTokenSelect,
  onPressDollarToggle,
  isEditable = true,
  showFeeInfo = false,
  feeText = 'fees 0.1%',
}: TokenAmountCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.amountContainer}>
          {isEditable ? (
            <TextInput
              value={amount}
              onChangeText={onChangeAmount}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="rgba(255, 255, 255, 0.3)"
              style={styles.amountInput}
              selectionColor={palette.primary}
            />
          ) : (
            <AppText
              style={[styles.amountText, !amount && styles.amountPlaceholder]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {amount || '0'}
            </AppText>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Select token, currently ${token.symbol}`}
          onPress={onPressTokenSelect}
          style={({ pressed }) => [styles.tokenPill, pressed && styles.pressed]}
        >
          <TokenIcon glyph={token.glyph} color={token.color} size={24} />
          <AppText style={styles.tokenTicker}>{token.symbol}</AppText>
          <NavArrowRight width={12} height={12} color={palette.white} strokeWidth={3} />
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Value ${dollarAmount}`}
          onPress={onPressDollarToggle}
          style={({ pressed }) => [styles.dollarPill, pressed && styles.pressed]}
        >
          <RefreshDouble width={18} height={18} color={palette.white} strokeWidth={1.8} />
          <AppText style={styles.dollarText}>{dollarAmount}</AppText>
        </Pressable>

        {showFeeInfo ? (
          <View style={styles.feeContainer}>
            <AppText style={styles.feeLabel}>Auto</AppText>
            <View style={styles.feeValueGroup}>
              <AppText style={styles.feeText}>{feeText}</AppText>
              <InfoCircle width={12} height={12} color={palette.white} strokeWidth={1.8} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 137,
    backgroundColor: palette.surface,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 12,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  amountContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  amountInput: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 48,
    paddingVertical: 0,
    paddingHorizontal: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  amountText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 48,
    includeFontPadding: false,
  },
  amountPlaceholder: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  tokenPill: {
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 100,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tokenTicker: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 18,
    lineHeight: 21,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 45,
  },
  dollarPill: {
    height: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 100,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dollarText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 18,
    lineHeight: 21,
  },
  feeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 6,
  },
  feeLabel: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    opacity: 0.8,
  },
  feeValueGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  feeText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
  },
  pressed: {
    opacity: 0.7,
  },
});

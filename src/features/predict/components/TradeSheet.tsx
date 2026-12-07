import { Check, Xmark } from 'iconoir-react-native';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Market, MarketOutcome } from '@/features/predict/domain/types';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatUsd } from '@/shared/utils/format';

type TradeSheetProps = {
  visible: boolean;
  market: Market;
  outcome: MarketOutcome;
  side?: 'YES' | 'NO';
  onClose: () => void;
};

const QUICK_AMOUNTS = [10, 25, 50, 100];

export function TradeSheet({
  visible,
  market,
  outcome,
  side = 'YES',
  onClose,
}: TradeSheetProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { summary, placePrediction } = useWallet();
  const [amountText, setAmountText] = useState('25');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const amount = Number.parseFloat(amountText) || 0;
  const shares = amount > 0 ? amount / (outcome.price / 100) : 0;
  const payout = shares;

  const handleClose = () => {
    setAmountText('25');
    setError('');
    setSuccess(false);
    onClose();
  };

  const accent = useMemo(() => {
    if (
      side === 'NO' ||
      outcome.id === 'no' ||
      outcome.id === 'down' ||
      outcome.id === 'mouz'
    ) {
      return palette.red;
    }
    return palette.green;
  }, [outcome.id, side]);

  const handlePlace = () => {
    const result = placePrediction({
      marketId: market.id,
      marketTitle: market.title,
      outcome: outcome.label,
      side,
      amount,
      price: outcome.price,
      icon: market.glyph === 'btc' ? 'bitcoin' : market.glyph === 'cs' ? 'sports' : 'politics',
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError('');
    setSuccess(true);
    showToast('Prediction placed');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.host}>
        <Pressable
          style={styles.scrim}
          onPress={handleClose}
          accessibilityLabel="Close trade sheet"
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}
        >
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={styles.handle} />

            {success ? (
              <View style={styles.success}>
                <View style={styles.successIcon}>
                  <Check width={36} height={36} color={palette.white} strokeWidth={2.4} />
                </View>
                <AppText variant="displaySmall" align="center">
                  You&apos;re in.
                </AppText>
                <AppText variant="body" color="textSecondary" align="center">
                  {formatUsd(amount)} on {outcome.label} at {outcome.price}¢.
                </AppText>
                <View style={styles.successCard}>
                  <View style={styles.successRow}>
                    <AppText variant="caption" color="textTertiary">
                      Potential payout
                    </AppText>
                    <AppText style={styles.successValue}>{formatUsd(payout)}</AppText>
                  </View>
                  <View style={styles.successRow}>
                    <AppText variant="caption" color="textTertiary">
                      Position
                    </AppText>
                    <AppText style={styles.successValue}>
                      {shares.toFixed(1)} shares
                    </AppText>
                  </View>
                </View>
                <AppButton label="Done" onPress={handleClose} style={styles.fullButton} />
                <AppText variant="caption" color="textTertiary" align="center">
                  Your position is now live in the market.
                </AppText>
              </View>
            ) : (
              <>
                <View style={styles.header}>
                  <View style={styles.headerCopy}>
                    <AppText variant="labelSmall" color="textTertiary">
                      MAKE A PREDICTION
                    </AppText>
                    <AppText variant="subtitle" numberOfLines={2}>
                      {market.title}
                    </AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={handleClose}
                    style={styles.close}
                  >
                    <Xmark width={19} height={19} color={palette.white} strokeWidth={1.8} />
                  </Pressable>
                </View>

                <View style={styles.outcomePill}>
                  <View style={[styles.outcomeDot, { backgroundColor: accent }]} />
                  <AppText style={styles.outcomeName}>{outcome.label}</AppText>
                  <AppText style={[styles.outcomePrice, { color: accent }]}>
                    {outcome.price}¢
                  </AppText>
                  <AppText variant="micro" color="textTertiary">
                    {outcome.price}% implied
                  </AppText>
                </View>

                <View style={styles.amountSection}>
                  <View style={styles.amountLabelRow}>
                    <AppText variant="label" color="textSecondary">
                      Amount
                    </AppText>
                    <AppText variant="caption" color="textTertiary">
                      Available {formatUsd(summary.cash)}
                    </AppText>
                  </View>

                  <View style={styles.amountInputWrap}>
                    <AppText style={styles.dollar}>$</AppText>
                    <TextInput
                      value={amountText}
                      onChangeText={(value) => {
                        setAmountText(value.replace(/[^0-9.]/g, ''));
                        setError('');
                      }}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={palette.textTertiary}
                      style={styles.amountInput}
                      selectionColor={palette.primary}
                    />
                    <AppText style={styles.currency}>USD</AppText>
                  </View>

                  <View style={styles.quickRow}>
                    {QUICK_AMOUNTS.map((quick) => (
                      <Pressable
                        key={quick}
                        accessibilityRole="button"
                        accessibilityLabel={`Set amount to ${quick} dollars`}
                        onPress={() => {
                          setAmountText(String(quick));
                          setError('');
                        }}
                        style={[
                          styles.quickChip,
                          amount === quick && {
                            backgroundColor: palette.primaryMuted,
                            borderColor: palette.primarySoft,
                          },
                        ]}
                      >
                        <AppText
                          style={[
                            styles.quickText,
                            amount === quick && { color: palette.primary },
                          ]}
                        >
                          ${quick}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.summary}>
                  <View style={styles.summaryRow}>
                    <AppText variant="caption" color="textTertiary">
                      Shares
                    </AppText>
                    <AppText style={styles.summaryValue}>{shares.toFixed(2)}</AppText>
                  </View>
                  <View style={styles.summaryRow}>
                    <AppText variant="caption" color="textTertiary">
                      Potential payout
                    </AppText>
                    <AppText style={[styles.summaryValue, { color: palette.primary }]}>
                      {formatUsd(payout)}
                    </AppText>
                  </View>
                  <View style={styles.summaryRow}>
                    <AppText variant="caption" color="textTertiary">
                      Network fee
                    </AppText>
                    <AppText style={styles.summaryValue}>$0.00</AppText>
                  </View>
                </View>

                {error ? (
                  <AppText variant="caption" style={styles.error}>
                    {error}
                  </AppText>
                ) : null}

                <AppButton
                  label={`Place prediction · ${formatUsd(amount, { decimals: 0 })}`}
                  onPress={handlePlace}
                  disabled={amount <= 0}
                />
                <AppText variant="micro" color="textTertiary" align="center">
                  Play balance only. No real funds are moved in this preview.
                </AppText>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.66)',
  },
  keyboard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  sheet: {
    backgroundColor: '#111113',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingTop: 10,
    paddingHorizontal: 20,
    gap: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginBottom: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingHorizontal: 12,
    height: 44,
  },
  outcomeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  outcomeName: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
  outcomePrice: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 19,
  },
  amountSection: {
    gap: 8,
  },
  amountLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountInputWrap: {
    height: 64,
    borderRadius: 18,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  dollar: {
    fontFamily: Fonts.displayRegular,
    fontSize: 26,
    lineHeight: 31,
    color: palette.textTertiary,
  },
  amountInput: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.displaySemibold,
    fontSize: 30,
    lineHeight: 36,
    padding: 0,
    marginLeft: 3,
    minWidth: 0,
  },
  currency: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.textTertiary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 7,
  },
  quickChip: {
    flex: 1,
    height: 34,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textSecondary,
  },
  summary: {
    gap: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    padding: 13,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryValue: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.offWhite,
  },
  error: {
    color: palette.red,
  },
  fullButton: {
    width: '100%',
    marginTop: 4,
  },
  success: {
    alignItems: 'center',
    paddingTop: 14,
    gap: 9,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: palette.surface,
    padding: 14,
    gap: 10,
    marginTop: 7,
  },
  successRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  successValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 17,
    color: palette.offWhite,
  },
});

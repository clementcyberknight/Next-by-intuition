import { Image } from 'expo-image';
import { Check, NavArrowRight, Xmark } from 'iconoir-react-native';
import { useCallback, useMemo, useState } from 'react';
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
import { MarketGlyph } from '@/design/components/MarketGlyph';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Market, MarketOutcome } from '@/features/predict/domain/types';
import { TokenImages } from '@/shared/data/images';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatUsd } from '@/shared/utils/format';

type TradeSheetProps = {
  visible: boolean;
  market: Market;
  outcome: MarketOutcome;
  side?: 'YES' | 'NO';
  isUpDown?: boolean;
  onClose: () => void;
};

const QUICK_AMOUNTS = [20, 50, 100, 250] as const;

function formatAmountWithCommas(raw: string): string {
  const [intPart, decPart] = raw.split('.');
  const formattedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function TradeSheet({
  visible,
  market,
  outcome,
  side = 'YES',
  isUpDown = false,
  onClose,
}: TradeSheetProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { usdcBalance, placeLivePrediction } = useWallet();
  const [amountText, setAmountText] = useState('0');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isNo = side === 'NO' || outcome.id.endsWith(':no');
  const effectivePrice = isNo
    ? (outcome.noPrice ?? Math.max(0.1, Math.round((100 - outcome.price) * 10) / 10))
    : outcome.price;

  const amount = Number.parseFloat(amountText) || 0;
  const toWin = amount > 0 && effectivePrice > 0 ? amount / (effectivePrice / 100) : 0;
  const availableBalance = usdcBalance;

  const sidePrefix = isUpDown
    ? isNo || outcome.label.toLowerCase() === 'down'
      ? 'Down'
      : 'Up'
    : isNo
      ? 'No'
      : 'Yes';
  const headerLabel = `${sidePrefix} · ${isUpDown ? market.title : outcome.label}`;

  const handleClose = useCallback(() => {
    setAmountText('0');
    setError('');
    setSuccess(false);
    onClose();
  }, [onClose]);

  const handlePlace = useCallback(async () => {
    if (submitting || amount <= 0) return;
    const cleanMarketId = outcome.id.replace(/:no$/, '');
    const tradeInput = {
      marketId: cleanMarketId || market.id,
      marketTitle: market.title,
      outcome: outcome.label,
      side: isNo ? ('NO' as const) : ('YES' as const),
      amount,
      price: effectivePrice,
      icon: (market.glyph === 'btc'
        ? 'bitcoin'
        : market.glyph === 'cs' || market.glyph === 'nba'
          ? 'sports'
          : 'politics') as 'bitcoin' | 'sports' | 'politics',
    };

    setSubmitting(true);
    setError('');
    try {
      const result = await placeLivePrediction(tradeInput);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      showToast('Signed & submitted to Jupiter');
    } finally {
      setSubmitting(false);
    }
  }, [
    amount,
    effectivePrice,
    isNo,
    market.glyph,
    market.id,
    market.title,
    outcome.id,
    outcome.label,
    placeLivePrediction,
    showToast,
    submitting,
  ]);

  const oddsLabel = useMemo(
    () => `Odds ${Number.isInteger(effectivePrice) ? effectivePrice : effectivePrice.toFixed(1)}¢`,
    [effectivePrice],
  );

  const canConfirm = amount > 0 && !submitting;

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
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 12, 22) }]}>
            <View style={styles.handle} />

            {success ? (
              <View style={styles.success}>
                <View style={styles.successIcon}>
                  <Check width={34} height={34} color={palette.white} strokeWidth={2.4} />
                </View>
                <AppText variant="displaySmall" align="center">
                  Order submitted.
                </AppText>
                <AppText variant="body" color="textSecondary" align="center">
                  {formatUsd(amount)} on {headerLabel} ({oddsLabel}).
                </AppText>
                <AppButton
                  label="Done"
                  variant="primary"
                  onPress={handleClose}
                  style={styles.fullBtn}
                />
              </View>
            ) : (
              <>
                {/* Top Header: Thumbnail + Title/Odds + Close X (Screenshots 3 & 4) */}
                <View style={styles.header}>
                  <View style={styles.thumb}>
                    {outcome.imageUrl || market.imageUrl ? (
                      <Image
                        source={{ uri: (outcome.imageUrl ?? market.imageUrl) as string }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                      />
                    ) : (
                      <MarketGlyph glyph={market.glyph} accent={palette.primary} size={42} />
                    )}
                  </View>
                  <View style={styles.headerCopy}>
                    <AppText style={styles.headerTitle} numberOfLines={1}>
                      {headerLabel}
                    </AppText>
                    <AppText style={styles.headerOdds}>{oddsLabel}</AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={handleClose}
                    style={styles.closeBtn}
                  >
                    <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
                  </Pressable>
                </View>

                {/* Centered Hero $0 + Green "To win $0.00" (Screenshots 3 & 4) */}
                <View style={styles.heroAmount}>
                  <View style={styles.heroInputRow}>
                    <AppText style={styles.heroDollar}>$</AppText>
                    <TextInput
                      value={formatAmountWithCommas(amountText)}
                      onChangeText={(value) => {
                        const stripped = value.replace(/[^0-9.]/g, '');
                        const [intPart, ...rest] = stripped.split('.');
                        const normalizedInt =
                          intPart === '' ? '0' : intPart.replace(/^0+(?=\d)/, '');
                        const next =
                          rest.length > 0
                            ? `${normalizedInt}.${rest.join('').slice(0, 2)}`
                            : normalizedInt;
                        setAmountText(next);
                        setError('');
                      }}
                      keyboardType="decimal-pad"
                      style={styles.heroInput}
                      selectionColor={palette.primary}
                      maxLength={14}
                    />
                  </View>
                  <AppText style={styles.toWinText}>
                    To win {formatUsd(toWin)}
                  </AppText>
                </View>

                {/* Quick Amount Pills: $20 | $50 | $100 | $250 */}
                <View style={styles.quickRow}>
                  {QUICK_AMOUNTS.map((quick) => {
                    const selected = amount === quick;
                    return (
                      <Pressable
                        key={quick}
                        accessibilityRole="button"
                        onPress={() => {
                          setAmountText(String(quick));
                          setError('');
                        }}
                        style={[styles.quickPill, selected && styles.quickPillSelected]}
                      >
                        <AppText
                          style={[
                            styles.quickPillText,
                            selected && styles.quickPillTextSelected,
                          ]}
                        >
                          ${quick}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Pay with + Total rows (Screenshots 3 & 4) */}
                <View style={styles.metaRows}>
                  <View style={styles.metaRow}>
                    <AppText style={styles.metaLabel}>Pay with</AppText>
                    <View style={styles.payWithRight}>
                      <Image
                        source={TokenImages.usdc}
                        style={styles.usdcIcon}
                        contentFit="cover"
                      />
                      <AppText style={styles.payWithValue}>
                        Wallet USDC ({formatUsd(availableBalance)})
                      </AppText>
                      <NavArrowRight width={15} height={15} color={palette.textTertiary} strokeWidth={2} />
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <AppText style={styles.totalLabel}>Total</AppText>
                    <AppText style={styles.totalValue}>
                      ${amount > 0 ? amount.toLocaleString('en-US') : '0'}
                    </AppText>
                  </View>
                </View>

                {error ? (
                  <View style={styles.errorBanner}>
                    <AppText variant="caption" color="danger">
                      {error}
                    </AppText>
                  </View>
                ) : null}

                {/* Confirm Pill Button */}
                <Pressable
                  accessibilityRole="button"
                  disabled={!canConfirm}
                  onPress={() => void handlePlace()}
                  style={[
                    styles.confirmBtn,
                    canConfirm ? styles.confirmBtnActive : styles.confirmBtnDisabled,
                  ]}
                >
                  <AppText
                    style={[
                      styles.confirmText,
                      !canConfirm && styles.confirmTextDisabled,
                    ]}
                  >
                    {submitting ? 'Signing & Confirming…' : 'Confirm'}
                  </AppText>
                </Pressable>

                <AppText style={styles.legalText} align="center">
                  Trades sign on-device and execute via Jupiter Prediction Markets.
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
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: palette.overlay,
  },
  keyboard: {
    width: '100%',
  },
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 20,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 42,
    height: 42,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  headerOdds: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    color: palette.textSecondary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAmount: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  heroInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDollar: {
    fontFamily: Fonts.displayBold,
    fontSize: 48,
    lineHeight: 56,
    color: palette.white,
  },
  heroInput: {
    fontFamily: Fonts.displayBold,
    fontSize: 48,
    lineHeight: 56,
    color: palette.white,
    padding: 0,
    minWidth: 34,
    textAlign: 'center',
  },
  toWinText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 19,
    color: palette.green,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickPill: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPillSelected: {
    backgroundColor: palette.primaryMuted,
    borderWidth: 1,
    borderColor: palette.primary,
  },
  quickPillText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 14,
    lineHeight: 18,
    color: palette.white,
  },
  quickPillTextSelected: {
    color: palette.primaryLight,
  },
  metaRows: {
    gap: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    color: palette.textSecondary,
  },
  payWithRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  usdcIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  payWithValue: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  totalLabel: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    color: palette.textSecondary,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  },
  totalValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  errorBanner: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  confirmBtn: {
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnActive: {
    backgroundColor: palette.primary,
  },
  confirmBtnDisabled: {
    backgroundColor: palette.surfaceSoft,
  },
  confirmText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  confirmTextDisabled: {
    color: palette.textTertiary,
  },
  legalText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textTertiary,
  },
  success: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  successIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  fullBtn: {
    width: '100%',
    marginTop: 8,
  },
});

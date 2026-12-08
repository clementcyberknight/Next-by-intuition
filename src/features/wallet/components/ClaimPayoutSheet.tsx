import { LinearGradient } from 'expo-linear-gradient';
import { Check, Xmark } from 'iconoir-react-native';
import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { PaperPosition } from '@/features/wallet/domain/walletTypes';
import {
  claimJupiterPayout,
  sellJupiterPosition,
} from '@/services/api/jupiterApi';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatUsd } from '@/shared/utils/format';

type ClaimPayoutSheetProps = {
  position: PaperPosition | null;
  onClose: () => void;
  onViewMarket: (marketId: string) => void;
};

/**
 * MetaMask-pattern Prediction Claim & Position Close sheet:
 * - Top-left close button + celebratory gradient backdrop
 * - Centered payout amount + signed Net P&L (%)
 * - Footer card with position summary + primary Claim / Sell CTA landed via Jupiter
 */
export function ClaimPayoutSheet({
  position,
  onClose,
  onViewMarket,
}: ClaimPayoutSheetProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address, refreshSolBalance } = useWallet();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setError(null);
    setSignature(null);
    onClose();
  }, [onClose]);

  const isClaimable = Boolean(position?.claimable);
  const valueUsd = position
    ? isClaimable
      ? (position.payoutUsd ?? position.shares)
      : position.shares * (position.currentPrice / 100)
    : 0;
  const pnlUsd = position ? valueUsd - position.amount : 0;
  const pnlPct = position && position.amount > 0 ? (pnlUsd / position.amount) * 100 : 0;
  const isLoss = pnlUsd < 0;

  const handleConfirm = useCallback(async () => {
    if (!position || !address || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isClaimable) {
        const res = await claimJupiterPayout({
          positionPubkey: position.id,
          ownerPubkey: address,
        });
        setSignature(res.signature);
        showToast(`Payout claimed via ${res.landedVia === 'jupiter' ? 'Jupiter' : 'Solana'}`);
      } else {
        const res = await sellJupiterPosition({
          positionPubkey: position.id,
          ownerPubkey: address,
        });
        if (res.status !== 'Success') {
          setError(res.error ?? 'Sell transaction failed.');
          return;
        }
        setSignature(res.signature ?? 'confirmed');
        showToast('Position sold via Jupiter');
      }
      void refreshSolBalance();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed.';
      console.error('[claim-sheet] Action failed:', err);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }, [address, isClaimable, position, refreshSolBalance, showToast, submitting]);

  if (!position) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.host}>
        <Pressable style={styles.scrim} onPress={handleClose} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 14, 24) },
          ]}
        >
          <LinearGradient
            colors={['rgba(0, 82, 255, 0.28)', 'rgba(26, 26, 26, 0)']}
            style={styles.glowBg}
            pointerEvents="none"
          />

          {/* Top-left circular close button (MetaMask predict-claim-info pattern) */}
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={handleClose}
              style={styles.closeCircle}
            >
              <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                handleClose();
                onViewMarket(position.marketId);
              }}
              style={styles.marketLinkPill}
            >
              <AppText style={styles.marketLinkText}>View market</AppText>
            </Pressable>
          </View>

          {signature ? (
            <View style={styles.centerBlock}>
              <View style={styles.successIcon}>
                <Check width={34} height={34} color={palette.white} strokeWidth={2.4} />
              </View>
              <AppText variant="displaySmall" align="center">
                {isClaimable ? 'Payout claimed!' : 'Position closed.'}
              </AppText>
              <AppText variant="body" color="textSecondary" align="center">
                {formatUsd(valueUsd)} USDC settled directly to your wallet.
              </AppText>
              <AppText variant="caption" color="textTertiary" numberOfLines={1}>
                Tx {signature.slice(0, 12)}…{signature.slice(-8)}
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
              {/* Centered Claim Amount & Net P&L (MetaMask predict-claim-amount pattern) */}
              <View style={styles.amountBlock}>
                <AppText style={styles.summaryEyebrow}>
                  {isClaimable ? 'You won' : 'Current position value'}
                </AppText>
                <AppText style={styles.bigAmount}>{formatUsd(valueUsd)}</AppText>
                <AppText
                  style={[
                    styles.pnlText,
                    { color: isLoss ? palette.red : palette.green },
                  ]}
                >
                  {isLoss ? '-' : '+'}
                  {formatUsd(Math.abs(pnlUsd))} ({isLoss ? '' : '+'}
                  {pnlPct.toFixed(1)}%)
                </AppText>
              </View>

              {/* Footer Position Summary Card (MetaMask predict-claim-footer pattern) */}
              <View style={styles.summaryCard}>
                <AppText style={styles.positionTitle} numberOfLines={2}>
                  {position.marketTitle}
                </AppText>
                <View style={styles.metaRow}>
                  <AppText variant="caption" color="textTertiary">
                    Side · Contracts
                  </AppText>
                  <AppText style={styles.metaValue}>
                    {position.side} · {position.shares.toFixed(2)}
                  </AppText>
                </View>
                <View style={styles.metaRow}>
                  <AppText variant="caption" color="textTertiary">
                    Settlement fee
                  </AppText>
                  <AppText style={styles.metaValue}>
                    {isClaimable ? '$0.00 (Free claim)' : 'Jupiter market fee'}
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

              <AppButton
                label={
                  submitting
                    ? 'Signing & landing via Jupiter…'
                    : isClaimable
                      ? `Claim ${formatUsd(valueUsd)}`
                      : `Sell for ${formatUsd(valueUsd)}`
                }
                variant="primary"
                disabled={submitting}
                onPress={() => void handleConfirm()}
              />
            </>
          )}
        </View>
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
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderStrong,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 20,
    overflow: 'hidden',
  },
  glowBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketLinkPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  marketLinkText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: palette.white,
  },
  amountBlock: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  summaryEyebrow: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 20,
    color: palette.textSecondary,
  },
  bigAmount: {
    fontFamily: Fonts.displayBold,
    fontSize: 48,
    lineHeight: 56,
    color: palette.white,
    letterSpacing: -1,
  },
  pnlText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 15,
    lineHeight: 20,
  },
  summaryCard: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 16,
    gap: 10,
  },
  positionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaValue: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    color: palette.white,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  centerBlock: {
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

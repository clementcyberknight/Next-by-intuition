import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowUp,
  Check,
  CheckCircle,
  Copy,
  NavArrowLeft,
  NavArrowUp,
  ShieldCheck,
  Wallet,
} from 'iconoir-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { IconButton } from '@/design/components/IconButton';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import { sendSolanaViaJupiter } from '@/services/api/jupiterApi';
import { USDC_MINT } from '@/services/wallet/walletService';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { TokenImages } from '@/shared/data/images';
import { formatUsd, shortAddress } from '@/shared/utils/format';
import { solscanAccountUrl } from '@/services/wallet/walletService';
import * as Clipboard from 'expo-clipboard';

const QUICK_AMOUNTS = [10, 50, 100];

export function WithdrawScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address, usdcBalance, summary, refreshSolBalance } = useWallet();
  const cash = usdcBalance;

  const [amountText, setAmountText] = useState('');
  const [destination, setDestination] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const amount = Number.parseFloat(amountText) || 0;

  const submit = async () => {
    if (submitting) return;
    const to = destination.trim();
    if (!address) {
      setError('Wallet is not ready yet.');
      return;
    }
    if (to.length < 32 || to.length > 44) {
      setError('Enter a valid Solana destination address.');
      return;
    }
    if (to === address) {
      setError('Destination must be a different wallet.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (amount > cash) {
      setError('That amount is above your USDC balance.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await sendSolanaViaJupiter({
        from: address,
        to,
        amountAtomic: String(Math.floor(amount * 1_000_000)),
        mint: USDC_MINT,
      });
      setSuccess(true);
      void refreshSolBalance();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Withdrawal failed.';
      console.error('[withdraw] Jupiter transfer failed:', err);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <View style={styles.successScreen}>
        <LinearGradient
          colors={['#0052FF', '#003FC4', '#001B5E']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.ringOne} />
        <View style={styles.ringTwo} />
        <View style={[styles.successTop, { paddingTop: insets.top + 6 }]}>
          <IconButton
            accessibilityLabel="Close"
            onPress={() => router.replace('/(app)/(tabs)/wallet' as never)}
            style={styles.glassButton}
          >
            <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={1.8} />
          </IconButton>
          <AppText variant="heading" style={styles.whiteText}>
            Withdrawal
          </AppText>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.successBody}>
          <View style={styles.successIntro}>
            <View style={styles.successBadge}>
              <CheckCircle width={16} height={16} color={palette.white} strokeWidth={1.9} />
              <AppText style={styles.successBadgeText}>SECURED BY NEXT</AppText>
            </View>
            <AppText variant="displayMedium" align="center" style={styles.whiteText}>
              Money moves instantly.
            </AppText>
            <AppText variant="body" align="center" style={styles.blueMutedText}>
              You own your crypto. It&apos;s safe and untouchable.
            </AppText>
          </View>

          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <ArrowUp width={32} height={32} color={palette.black} strokeWidth={2.2} />
            </View>
            <AppText style={styles.withdrewLabel}>Withdrew</AppText>
            <AppText style={styles.withdrewAmount}>{formatUsd(amount)}</AppText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Copy wallet address"
              onPress={async () => {
                await Clipboard.setStringAsync(address);
                showToast('Address copied');
              }}
              style={styles.addressPill}
            >
              <Image
                source={TokenImages.solana}
                style={{ width: 16, height: 16, borderRadius: 8 }}
                contentFit="cover"
              />
              <AppText style={styles.addressText}>{shortAddress(address, 5)}</AppText>
              <Copy width={14} height={14} color="rgba(255,255,255,0.4)" strokeWidth={1.8} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View transaction on Solscan"
              onPress={() => {
                void Linking.openURL(solscanAccountUrl(address));
              }}
              style={styles.solscan}
            >
              <AppText style={styles.solscanText}>View on Solscan</AppText>
              <NavArrowUp width={13} height={13} color="#8FA0FF" strokeWidth={2} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Withdraw complete"
              onPress={() => router.replace('/(app)/(tabs)/wallet' as never)}
              style={styles.successButton}
            >
              <AppText style={styles.successButtonText}>Withdraw complete</AppText>
              <Check width={21} height={21} color={palette.black} strokeWidth={2.4} />
            </Pressable>

            <View style={styles.receiptRow}>
              <AppText variant="micro" color="textTertiary">
                {summary.openPositions} open positions
              </AppText>
              <View style={styles.receiptDot} />
              <AppText variant="micro" color="textTertiary">
                Instant · no fee
              </AppText>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <IconButton
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              style={styles.darkButton}
            >
              <NavArrowLeft width={20} height={20} color={palette.white} strokeWidth={1.8} />
            </IconButton>
            <View style={styles.topCopy}>
              <AppText variant="heading">Withdraw</AppText>
              <AppText variant="caption" color="textTertiary">
                To your Solana wallet
              </AppText>
            </View>
            <View style={styles.securePill}>
              <ShieldCheck width={13} height={13} color={palette.green} strokeWidth={1.9} />
              <AppText style={styles.secureText}>SECURE</AppText>
            </View>
          </View>

          <View style={styles.hero}>
            <AppText variant="displayMedium">Take your wins out.</AppText>
            <AppText variant="body" color="textSecondary">
              Move your available play balance to your Solana wallet. Instant, non-custodial, no
              network fee.
            </AppText>
          </View>

          <View style={styles.balanceCard}>
            <View style={styles.balanceTop}>
              <View style={styles.balanceIcon}>
                <Wallet width={18} height={18} color={palette.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.balanceCopy}>
                <AppText variant="caption" color="textTertiary">
                  Available to withdraw
                </AppText>
                <AppText style={styles.balanceValue}>{formatUsd(cash)}</AppText>
              </View>
            </View>

            <View style={styles.divider} />

            <AppText variant="label" color="textSecondary">
              Amount
            </AppText>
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
                style={styles.input}
                selectionColor={palette.primary}
              />
              <AppText style={styles.usd}>USD</AppText>
            </View>

            <View style={styles.quickRow}>
              {QUICK_AMOUNTS.map((quick) => (
                <Pressable
                  key={quick}
                  accessibilityRole="button"
                  accessibilityLabel={`Withdraw ${quick} dollars`}
                  onPress={() => {
                    setAmountText(String(Math.min(quick, Math.floor(cash))));
                    setError('');
                  }}
                  style={[
                    styles.quickChip,
                    amount === quick && styles.quickChipActive,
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Withdraw maximum"
                onPress={() => {
                  setAmountText(cash.toFixed(2));
                  setError('');
                }}
                style={styles.quickChip}
              >
                <AppText style={styles.quickText}>Max</AppText>
              </Pressable>
            </View>

            <View style={styles.destination}>
              <Image
                source={TokenImages.solana}
                style={{ width: 31, height: 31, borderRadius: 16 }}
                contentFit="cover"
              />
              <View style={styles.destinationCopy}>
                <AppText variant="label">Destination wallet</AppText>
                <TextInput
                  value={destination}
                  onChangeText={(value) => {
                    setDestination(value.trim());
                    setError('');
                  }}
                  placeholder="Solana address"
                  placeholderTextColor={palette.textTertiary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  selectionColor={palette.primary}
                  style={{ color: palette.white, fontSize: 13, padding: 0, marginTop: 2 }}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Paste address"
                onPress={async () => {
                  const text = await Clipboard.getStringAsync();
                  if (text) setDestination(text.trim());
                }}
                style={styles.connectedPill}
              >
                <AppText style={styles.connectedText}>PASTE</AppText>
              </Pressable>
            </View>

            {error ? (
              <AppText variant="caption" style={styles.error}>
                {error}
              </AppText>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm withdrawal"
              onPress={() => void submit()}
              disabled={amount <= 0 || submitting}
              style={[styles.submit, (amount <= 0 || submitting) && styles.submitDisabled]}
            >
              <AppText style={styles.submitText}>
                {submitting
                  ? 'Signing & landing via Jupiter…'
                  : `Withdraw ${amount > 0 ? formatUsd(amount) : ''}`}
              </AppText>
              <ArrowUp width={19} height={19} color={palette.white} strokeWidth={2.2} />
            </Pressable>

            <View style={styles.noteRow}>
              <Check width={13} height={13} color={palette.green} strokeWidth={2} />
              <AppText variant="micro" color="textTertiary">
                Instant settlement · no withdrawal fee
              </AppText>
            </View>
          </View>

          <View style={styles.security}>
            <ShieldCheck width={17} height={17} color={palette.textTertiary} strokeWidth={1.8} />
            <AppText variant="caption" color="textTertiary" style={styles.securityText}>
              Withdrawals are signed locally with your device-secured key. Next never has
              access to your funds.
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 34,
    gap: 22,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingTop: 8,
  },
  darkButton: {
    backgroundColor: palette.surface,
  },
  topCopy: {
    flex: 1,
    gap: 1,
  },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    backgroundColor: palette.greenMuted,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  secureText: {
    fontFamily: Fonts.bold,
    fontSize: 7,
    lineHeight: 9,
    letterSpacing: 0.6,
    color: palette.green,
  },
  hero: {
    gap: 6,
    marginTop: 4,
  },
  balanceCard: {
    borderRadius: 26,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 17,
    gap: 12,
  },
  balanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  balanceIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceCopy: {
    flex: 1,
    gap: 2,
  },
  balanceValue: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 23,
    lineHeight: 28,
    color: palette.white,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
  },
  amountInputWrap: {
    height: 64,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  dollar: {
    fontFamily: Fonts.displayRegular,
    fontSize: 27,
    lineHeight: 32,
    color: palette.textTertiary,
  },
  input: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.displaySemibold,
    fontSize: 30,
    lineHeight: 36,
    padding: 0,
    marginLeft: 3,
    minWidth: 0,
  },
  usd: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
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
  quickChipActive: {
    backgroundColor: palette.primaryMuted,
    borderColor: palette.primarySoft,
  },
  quickText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textSecondary,
  },
  destination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    padding: 11,
  },
  destinationIcon: {
    width: 31,
    height: 31,
    borderRadius: 16,
  },
  destinationCopy: {
    flex: 1,
    gap: 1,
  },
  connectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: palette.greenMuted,
  },
  connectedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.green,
  },
  connectedText: {
    fontFamily: Fonts.bold,
    fontSize: 6.5,
    lineHeight: 9,
    letterSpacing: 0.5,
    color: palette.green,
  },
  error: {
    color: palette.red,
  },
  submit: {
    height: 54,
    borderRadius: 27,
    backgroundColor: palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitDisabled: {
    opacity: 0.35,
  },
  submitText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  security: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    paddingHorizontal: 4,
  },
  securityText: {
    flex: 1,
    lineHeight: 18,
  },
  successScreen: {
    flex: 1,
    backgroundColor: '#3C48D9',
  },
  ringOne: {
    position: 'absolute',
    width: 520,
    height: 520,
    borderRadius: 260,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    top: -220,
    right: -240,
  },
  ringTwo: {
    position: 'absolute',
    width: 380,
    height: 380,
    borderRadius: 190,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    bottom: -160,
    left: -180,
  },
  successTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  glassButton: {
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderColor: 'rgba(255,255,255,0.16)',
  },
  headerSpacer: {
    width: 42,
  },
  whiteText: {
    color: palette.white,
  },
  blueMutedText: {
    color: 'rgba(255,255,255,0.68)',
  },
  successBody: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 22,
  },
  successIntro: {
    alignItems: 'center',
    gap: 7,
  },
  successBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(7,7,8,0.22)',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 3,
  },
  successBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 7,
    lineHeight: 9,
    letterSpacing: 0.8,
    color: palette.white,
  },
  successCard: {
    borderRadius: 32,
    backgroundColor: '#0B0B0D',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 18,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 16,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: palette.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  withdrewLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: palette.white,
  },
  withdrewAmount: {
    fontFamily: Fonts.displayRegular,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1,
    color: palette.white,
  },
  addressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.055)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 6,
  },
  solIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  addressText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(255,255,255,0.58)',
  },
  solscan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  solscanText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: '#8FA0FF',
  },
  successButton: {
    width: '100%',
    height: 54,
    borderRadius: 27,
    backgroundColor: palette.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 5,
  },
  successButtonText: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.black,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  receiptDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.textFaint,
  },
});

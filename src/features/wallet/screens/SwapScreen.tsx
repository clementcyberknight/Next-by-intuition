import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Check, DataTransferBoth } from 'iconoir-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppButton } from '@/design/components/AppButton';
import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { useWallet } from '@/shared/providers/WalletProvider';
import { TokenImages } from '@/shared/data/images';
import { formatUsd } from '@/shared/utils/format';

const SOL_PRICE = 246.18;

export function SwapScreen() {
  const router = useRouter();
  const { solBalance } = useWallet();
  const [amountText, setAmountText] = useState('0.25');
  const [success, setSuccess] = useState(false);
  const amount = Number.parseFloat(amountText) || 0;
  const usdcOut = amount * SOL_PRICE * 0.998;

  if (success) {
    return (
      <AppScreen edges={['top']} style={styles.screen}>
        <ScreenHeader title="Swap" />
        <View style={styles.successBody}>
          <View style={styles.successIcon}>
            <Check width={38} height={38} color={palette.white} strokeWidth={2.4} />
          </View>
          <AppText variant="displaySmall" align="center">
            Swap complete.
          </AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {formatUsd(usdcOut)} USDC added to your wallet.
          </AppText>
          <AppButton
            label="Done"
            onPress={() => router.replace('/(app)/(tabs)/wallet' as never)}
            style={styles.full}
          />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="Swap" subtitle="Solana · Devnet" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <View style={styles.titleBlock}>
            <AppText variant="displayMedium">Swap without the noise.</AppText>
            <AppText variant="body" color="textSecondary">
              Best route across Solana liquidity, signed on this device.
            </AppText>
          </View>

          <View style={styles.swapCard}>
            <View style={styles.tokenRow}>
              <View style={styles.tokenIdentity}>
                <Image source={TokenImages.solana} style={styles.tokenIcon} contentFit="cover" />
                <View>
                  <AppText variant="label">You pay</AppText>
                  <AppText style={styles.tokenSymbol}>SOL</AppText>
                </View>
              </View>
              <View style={styles.amountWrap}>
                <TextInput
                  value={amountText}
                  onChangeText={(value) => setAmountText(value.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  style={styles.amountInput}
                  selectionColor={palette.primary}
                  placeholder="0"
                  placeholderTextColor={palette.textTertiary}
                />
                <AppText variant="caption" color="textTertiary">
                  Balance {solBalance.toFixed(4)}
                </AppText>
              </View>
            </View>

            <View style={styles.swapDivider}>
              <View style={styles.swapDirection}>
                <DataTransferBoth width={18} height={18} color={palette.white} strokeWidth={1.9} />
              </View>
            </View>

            <View style={styles.tokenRow}>
              <View style={styles.tokenIdentity}>
                <Image source={TokenImages.usdc} style={styles.tokenIcon} contentFit="cover" />
                <View>
                  <AppText variant="label">You receive</AppText>
                  <AppText style={styles.tokenSymbol}>USDC</AppText>
                </View>
              </View>
              <View style={styles.amountWrap}>
                <AppText style={styles.receiveAmount}>{usdcOut.toFixed(2)}</AppText>
                <AppText variant="caption" color="textTertiary">
                  1 SOL = {SOL_PRICE.toFixed(2)} USDC
                </AppText>
              </View>
            </View>
          </View>

          <View style={styles.quoteCard}>
            <View style={styles.quoteRow}>
              <AppText variant="caption" color="textTertiary">
                Rate
              </AppText>
              <AppText style={styles.quoteValue}>1 SOL = {SOL_PRICE.toFixed(2)} USDC</AppText>
            </View>
            <View style={styles.quoteRow}>
              <AppText variant="caption" color="textTertiary">
                Slippage
              </AppText>
              <AppText style={styles.quoteValue}>0.5%</AppText>
            </View>
            <View style={styles.quoteRow}>
              <AppText variant="caption" color="textTertiary">
                Network fee
              </AppText>
              <AppText style={styles.quoteValue}>$0.00</AppText>
            </View>
          </View>

          <AppButton
            label="Review swap"
            variant="primary"
            onPress={() => setSuccess(true)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: palette.black },
  content: { paddingHorizontal: 20, paddingBottom: 30, gap: 18 },
  titleBlock: { gap: 5, marginTop: 6 },
  swapCard: {
    borderRadius: 24,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 15,
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 7,
  },
  tokenIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  tokenIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  tokenSymbol: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: palette.white,
  },
  amountWrap: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  amountInput: {
    width: '100%',
    textAlign: 'right',
    padding: 0,
    color: palette.white,
    fontFamily: Fonts.displaySemibold,
    fontSize: 26,
    lineHeight: 32,
  },
  receiveAmount: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 26,
    lineHeight: 32,
    color: palette.white,
  },
  swapDivider: {
    height: 1,
    backgroundColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  swapDirection: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: palette.surface,
  },
  quoteCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    padding: 13,
    gap: 9,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quoteValue: {
    fontFamily: Fonts.displayMedium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.offWhite,
  },
  successBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 9,
  },
  successIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  full: { width: '100%', marginTop: 8 },
});

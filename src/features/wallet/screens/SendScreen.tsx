import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Check, Send, User, WarningTriangle } from 'iconoir-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { formatUsd } from '@/shared/utils/format';

export function SendScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { cash } = useWallet();
  const [recipient, setRecipient] = useState('');
  const [amountText, setAmountText] = useState('25');
  const [sent, setSent] = useState(false);
  const amount = Number.parseFloat(amountText) || 0;

  if (sent) {
    return (
      <AppScreen edges={['top']} style={styles.screen}>
        <ScreenHeader title="Send" />
        <View style={styles.successBody}>
          <LinearGradient
            colors={[palette.primaryMuted, 'rgba(0,82,255,0)']}
            style={styles.successGlow}
          />
          <View style={styles.successIcon}>
            <Check width={38} height={38} color={palette.white} strokeWidth={2.4} />
          </View>
          <AppText variant="displaySmall" align="center">
            Sent.
          </AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {formatUsd(amount)} is on its way to your recipient.
          </AppText>
          <View style={styles.receipt}>
            <View style={styles.receiptRow}>
              <AppText variant="caption" color="textTertiary">
                To
              </AppText>
              <AppText style={styles.receiptValue}>{recipient || 'Solana wallet'}</AppText>
            </View>
            <View style={styles.receiptRow}>
              <AppText variant="caption" color="textTertiary">
                Network
              </AppText>
              <AppText style={styles.receiptValue}>Solana</AppText>
            </View>
            <View style={styles.receiptRow}>
              <AppText variant="caption" color="textTertiary">
                Status
              </AppText>
              <AppText style={[styles.receiptValue, { color: palette.green }]}>Confirmed</AppText>
            </View>
          </View>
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
      <ScreenHeader title="Send" subtitle="Solana · Devnet" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <AppText variant="displayMedium">Send to anyone.</AppText>
            <AppText variant="body" color="textSecondary">
              Paste a Solana address or choose a trader from your circle.
            </AppText>
          </View>

          <View style={styles.card}>
            <AppText variant="label" color="textSecondary">
              Recipient
            </AppText>
            <View style={styles.recipient}>
              <User width={18} height={18} color={palette.textTertiary} strokeWidth={1.8} />
              <TextInput
                value={recipient}
                onChangeText={setRecipient}
                placeholder="Solana address or @handle"
                placeholderTextColor={palette.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.recipientInput}
                selectionColor={palette.primary}
              />
            </View>

            <View style={styles.labelRow}>
              <AppText variant="label" color="textSecondary">
                Amount
              </AppText>
              <AppText variant="caption" color="textTertiary">
                Available {formatUsd(cash)}
              </AppText>
            </View>
            <View style={styles.amountInputWrap}>
              <AppText style={styles.dollar}>$</AppText>
              <TextInput
                value={amountText}
                onChangeText={(value) => setAmountText(value.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={palette.textTertiary}
                style={styles.amountInput}
                selectionColor={palette.primary}
              />
              <AppText style={styles.usd}>USD</AppText>
            </View>

            <View style={styles.quickRow}>
              {[10, 25, 50, 100].map((quick) => (
                <Pressable
                  key={quick}
                  onPress={() => setAmountText(String(quick))}
                  style={[styles.quickChip, amount === quick && styles.quickChipActive]}
                >
                  <AppText
                    style={[styles.quickText, amount === quick && { color: palette.primary }]}
                  >
                    ${quick}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.info}>
            <WarningTriangle width={18} height={18} color={palette.orange} strokeWidth={1.8} />
            <AppText variant="caption" color="textTertiary" style={styles.infoText}>
              Double-check the address. Solana transfers are final and cannot be reversed.
            </AppText>
          </View>

          <AppButton
            label="Review send"
            onPress={() => {
              if (amount <= 0 || recipient.trim().length < 4) {
                showToast('Add a recipient and amount', 'error');
                return;
              }
              setSent(true);
              showToast('Transfer confirmed');
            }}
            icon={<Send width={17} height={17} color={palette.white} strokeWidth={2} />}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: palette.black },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30, gap: 18 },
  hero: { gap: 5 },
  card: {
    borderRadius: 22,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 16,
    gap: 10,
  },
  recipient: {
    height: 50,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 13,
  },
  recipientInput: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 13,
    paddingVertical: 0,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  amountInputWrap: {
    height: 62,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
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
    fontSize: 29,
    lineHeight: 35,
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
  quickRow: { flexDirection: 'row', gap: 7 },
  quickChip: {
    flex: 1,
    height: 33,
    borderRadius: 11,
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
  info: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    paddingHorizontal: 3,
  },
  infoText: { flex: 1, lineHeight: 18 },
  successBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 9,
  },
  successGlow: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    top: 80,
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
  receipt: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 15,
    gap: 11,
    marginTop: 8,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
  },
  receiptValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: palette.offWhite,
  },
  full: { width: '100%', marginTop: 8 },
});

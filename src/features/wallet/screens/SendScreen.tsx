import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { TokenAmountCard } from '@/features/wallet/components/TokenAmountCard';
import { TokenPickerModal } from '@/features/wallet/components/TokenPickerModal';
import { WalletSheetHeader } from '@/features/wallet/components/WalletSheetHeader';
import { buildLiveTradeTokens, type TradeToken } from '@/features/wallet/data/tradeTokens';
import { formatDollar } from '@/features/wallet/domain/amounts';
import { sendSolanaViaJupiter, SOL_MINT } from '@/services/api/jupiterApi';
import { USDC_MINT } from '@/services/wallet/walletService';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

function RecipientInputCard({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) {
  const handlePaste = useCallback(async () => {
    const text = await Clipboard.getStringAsync();
    if (text) onChangeText(text.trim());
  }, [onChangeText]);

  return (
    <View style={styles.recipientCard}>
      <View style={styles.recipientRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="To: Solana address or .sol domain..."
          placeholderTextColor="rgba(255, 255, 255, 0.35)"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.recipientInput}
          selectionColor={palette.primary}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Paste address from clipboard"
          onPress={() => void handlePaste()}
          style={({ pressed }) => [styles.pasteButton, pressed && styles.pressed]}
        >
          <AppText style={styles.pasteText}>Paste</AppText>
        </Pressable>
      </View>
    </View>
  );
}

export function SendScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address, tokens, solBalance, usdcBalance, refreshSolBalance } = useWallet();
  const [sending, setSending] = useState(false);

  const liveTokens = useMemo(
    () => buildLiveTradeTokens(tokens, solBalance, usdcBalance),
    [solBalance, tokens, usdcBalance],
  );
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const token = useMemo(
    () => liveTokens.find((t) => t.id === selectedTokenId) ?? liveTokens[0],
    [liveTokens, selectedTokenId],
  );
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const parsedAmount = Number.parseFloat(amount) || 0;
  const dollarAmount = formatDollar(parsedAmount * token.price);

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(tabs)/wallet' as never);
  };

  const executeSend = async () => {
    if (parsedAmount <= 0) {
      showToast('Please enter an amount to send', 'error');
      return;
    }

    if (parsedAmount > token.amount) {
      showToast(`Available balance: ${token.amount} ${token.symbol}`, 'error');
      return;
    }

    const to = recipient.trim();

    if (!to) {
      showToast('Please enter a recipient address', 'error');
      return;
    }

    if (!address) {
      showToast('Wallet is not ready yet', 'error');
      return;
    }

    if (to.length < 32 || to.length > 44) {
      showToast('Enter a valid Solana address', 'error');
      return;
    }

    const numeric = Number.parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      showToast('Enter a valid amount', 'error');
      return;
    }

    if (sending) return;
    setSending(true);
    try {
      const isSol = token.symbol.toUpperCase() === 'SOL';
      const decimals = isSol ? 9 : 6;
      const amountAtomic = String(Math.floor(numeric * 10 ** decimals));
      const mint = isSol ? SOL_MINT : USDC_MINT;

      const res = await sendSolanaViaJupiter({
        from: address,
        to,
        amountAtomic,
        mint,
      });

      showToast(
        `Sent ${amount} ${token.symbol} via ${res.landedVia === 'jupiter' ? 'Jupiter' : 'Solana'}`,
      );
      setAmount('');
      setRecipient('');
      void refreshSolBalance();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transfer failed';
      console.error('[send] Jupiter transfer failed:', err);
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <AppScreen edges={[]} style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <WalletSheetHeader title="Send" onClose={handleClose} />

      <KeyboardAvoidingView style={styles.keyboardContainer} behavior="padding">
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <TokenAmountCard
              token={token}
              amount={amount}
              onChangeAmount={setAmount}
              dollarAmount={dollarAmount}
              onPressTokenSelect={() => setPickerOpen(true)}
              isEditable
              showFeeInfo
              feeText="fees 0.1%"
            />

            <RecipientInputCard value={recipient} onChangeText={setRecipient} />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send transaction"
            disabled={sending}
            onPress={() => void executeSend()}
            style={({ pressed }) => [styles.sendButton, (pressed || sending) && styles.pressed]}
          >
            <AppText style={styles.sendButtonText}>
              {sending ? 'Signing & sending via Jupiter…' : 'Send'}
            </AppText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <TokenPickerModal
        visible={pickerOpen}
        tokens={liveTokens}
        onClose={() => setPickerOpen(false)}
        onSelectToken={(picked: TradeToken) => setSelectedTokenId(picked.id)}
        mode="input"
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    flexGrow: 1,
  },
  formContainer: {
    width: '100%',
  },
  recipientCard: {
    width: '100%',
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 14,
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  recipientInput: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 15,
    lineHeight: 18,
    padding: 0,
    outlineWidth: 0,
    outlineStyle: 'none' as 'solid',
  },
  pasteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  pasteText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 13,
  },
  sendButton: {
    width: '100%',
    height: 57,
    backgroundColor: palette.primary,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
  },
  sendButtonText: {
    color: palette.white,
    fontFamily: Fonts.displayMedium,
    fontSize: 18,
    lineHeight: 21,
  },
  pressed: {
    opacity: 0.8,
  },
});

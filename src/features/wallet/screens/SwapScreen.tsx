import { useRouter } from 'expo-router';
import { RefreshDouble } from 'iconoir-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { TokenAmountCard } from '@/features/wallet/components/TokenAmountCard';
import { TokenPickerModal } from '@/features/wallet/components/TokenPickerModal';
import { WalletSheetHeader } from '@/features/wallet/components/WalletSheetHeader';
import { buildLiveTradeTokens, type TradeToken } from '@/features/wallet/data/tradeTokens';
import { formatDollar, formatTokenAmount } from '@/features/wallet/domain/amounts';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { executeJupiterSwap, fetchJupiterSwapQuote } from '@/services/api/jupiterApi';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

const SLIPPAGE_BPS = 50;
const QUOTE_DEBOUNCE_MS = 500;

function SwapSwitchButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.switchContainer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch swap tokens"
        onPress={onPress}
        style={({ pressed }) => [styles.switchButton, pressed && styles.switchPressed]}
      >
        <View style={styles.switchCircle}>
          <RefreshDouble width={20} height={20} color={palette.white} strokeWidth={2} />
        </View>
      </Pressable>
    </View>
  );
}

export function SwapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address, tokens, solBalance, usdcBalance, refreshSolBalance } = useWallet();

  const swapTokens = useMemo(
    () =>
      buildLiveTradeTokens(tokens, solBalance, usdcBalance).filter(
        (token) => token.mint !== null,
      ),
    [solBalance, tokens, usdcBalance],
  );
  const [inputTokenId, setInputTokenId] = useState<string | null>(null);
  const [outputTokenId, setOutputTokenId] = useState<string | null>(null);
  const inputToken: TradeToken =
    swapTokens.find((t) => t.id === inputTokenId) ?? swapTokens[0];
  const outputToken: TradeToken =
    swapTokens.find((t) => t.id === outputTokenId) ??
    swapTokens.find((t) => t.id !== inputToken.id) ??
    swapTokens[0];
  const setInputToken = (token: TradeToken) => setInputTokenId(token.id);
  const setOutputToken = (token: TradeToken) => setOutputTokenId(token.id);
  const [inputAmount, setInputAmount] = useState('');
  const [quote, setQuote] = useState<{ key: string; outAmount: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'input' | 'output' | null>(null);

  const parsedInput = Number.parseFloat(inputAmount) || 0;
  const rawAmount = Math.floor(parsedInput * 10 ** inputToken.decimals);
  const inputMint = inputToken.mint;
  const outputMint = outputToken.mint;
  const quoteKey = `${inputMint ?? 'x'}:${outputMint ?? 'x'}:${rawAmount}`;

  useEffect(() => {
    if (parsedInput <= 0 || inputMint === null || outputMint === null || inputMint === outputMint) {
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      fetchJupiterSwapQuote({
        inputMint,
        outputMint,
        amount: String(rawAmount),
        slippageBps: SLIPPAGE_BPS,
      })
        .then((next) => {
          if (active) setQuote({ key: quoteKey, outAmount: next.outAmount });
        })
        .catch((error: unknown) => {
          console.warn('[swap] Quote failed', error);
          if (active) setQuote(null);
        });
    }, QUOTE_DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [parsedInput, rawAmount, inputMint, outputMint, quoteKey]);

  // Only trust a quote that was requested for the current pair and amount.
  const quoteOut = quote?.key === quoteKey ? quote.outAmount : null;

  // Fall back to a price-ratio estimate until the live quote lands.
  const estimatedOut =
    parsedInput > 0 && outputToken.price > 0
      ? (parsedInput * inputToken.price * 0.999) / outputToken.price
      : 0;
  const outputTokens = quoteOut ? Number(quoteOut) / 10 ** outputToken.decimals : estimatedOut;

  const outputAmountText = parsedInput > 0 ? formatTokenAmount(outputTokens) : '';
  const inputDollarAmount = formatDollar(parsedInput * inputToken.price);
  const outputDollarAmount = formatDollar(parsedInput > 0 ? outputTokens * outputToken.price : 0);

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(app)/(tabs)/wallet' as never);
  };

  const switchTokens = () => {
    setInputToken(outputToken);
    setOutputToken(inputToken);
  };

  const selectToken = (token: TradeToken) => {
    if (pickerTarget === 'input') {
      if (token.id === outputToken.id) switchTokens();
      else setInputToken(token);
    } else if (pickerTarget === 'output') {
      if (token.id === inputToken.id) switchTokens();
      else setOutputToken(token);
    }
    setPickerTarget(null);
  };

  const executeSwap = async () => {
    if (submitting) return;

    if (parsedInput <= 0) {
      showToast('Please enter an amount to swap', 'error');
      return;
    }

    if (inputToken.id === outputToken.id) {
      showToast('Select two different tokens', 'error');
      return;
    }

    if (!address) {
      showToast('Wallet is not ready yet', 'error');
      return;
    }

    if (parsedInput > inputToken.amount) {
      showToast(`You have ${inputToken.amount} ${inputToken.symbol}`, 'error');
      return;
    }

    if (inputMint === null || outputMint === null) {
      showToast('This pair is not supported yet', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await executeJupiterSwap({
        taker: address,
        inputMint,
        outputMint,
        amount: String(rawAmount),
        slippageBps: SLIPPAGE_BPS,
      });

      if (result.status !== 'Success') {
        showToast(result.error ?? 'Swap failed', 'error');
        return;
      }

      showToast(`Swapped ${inputAmount} ${inputToken.symbol}`);
      setInputAmount('');
      setQuote(null);
      void refreshSolBalance();
    } catch (error: unknown) {
      showToast(error instanceof Error ? error.message : 'Unable to execute swap', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppScreen edges={[]} style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <WalletSheetHeader title="Swap" onClose={handleClose} />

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
          <View style={styles.swapCardsContainer}>
            <TokenAmountCard
              token={inputToken}
              amount={inputAmount}
              onChangeAmount={setInputAmount}
              dollarAmount={inputDollarAmount}
              onPressTokenSelect={() => setPickerTarget('input')}
              isEditable
              showFeeInfo={false}
            />

            <SwapSwitchButton onPress={switchTokens} />

            <TokenAmountCard
              token={outputToken}
              amount={outputAmountText}
              dollarAmount={outputDollarAmount}
              onPressTokenSelect={() => setPickerTarget('output')}
              isEditable={false}
              showFeeInfo
              feeText="fees 0.1%"
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Make swap"
            onPress={() => void executeSwap()}
            disabled={submitting}
            style={({ pressed }) => [
              styles.swapButton,
              submitting && styles.swapButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={palette.white} />
            ) : (
              <AppText style={styles.swapButtonText}>Make swap</AppText>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <TokenPickerModal
        visible={pickerTarget !== null}
        tokens={swapTokens}
        onClose={() => setPickerTarget(null)}
        onSelectToken={selectToken}
        mode={pickerTarget === 'input' ? 'input' : 'output'}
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
  swapCardsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  switchContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -16,
    zIndex: 10,
  },
  switchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.primary,
    borderWidth: 2.5,
    borderColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPressed: {
    transform: [{ scale: 0.94 }],
  },
  swapButton: {
    width: '100%',
    height: 57,
    backgroundColor: palette.primary,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
  },
  swapButtonDisabled: {
    opacity: 0.6,
  },
  swapButtonText: {
    color: palette.white,
    fontFamily: Fonts.displayMedium,
    fontSize: 18,
    lineHeight: 21,
  },
  pressed: {
    opacity: 0.8,
  },
});

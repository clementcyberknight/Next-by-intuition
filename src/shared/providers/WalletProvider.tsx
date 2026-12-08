import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { WalletToken } from '@/features/wallet/data/tokens';
import type {
  PaperPosition,
  PaperSummary,
  PlacePredictionInput,
  WalletActivity,
} from '@/features/wallet/domain/walletTypes';
import {
  executeJupiterPredictionTrade,
  fetchJupiterPositions,
} from '@/services/api/jupiterApi';
import {
  fetchHeliusSolBalance,
  fetchWalletTokens,
} from '@/services/api/tokenInfoApi';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import {
  ensureWalletOnce,
  getRecoveryPhrase,
  restoreWallet,
} from '@/services/wallet/walletService';

type PredictionResult = { ok: true; signature?: string } | { ok: false; error: string };

type WalletContextValue = {
  ready: boolean;
  address: string;
  isNewWallet: boolean;
  solBalance: number;
  usdcBalance: number;
  tokens: WalletToken[];
  walletError: string | null;
  isRefreshing: boolean;
  refreshSolBalance: () => Promise<void>;
  cash: number;
  positions: PaperPosition[];
  activities: WalletActivity[];
  summary: PaperSummary;
  copiedTraders: string[];
  placeLivePrediction: (input: PlacePredictionInput) => Promise<PredictionResult>;
  toggleCopiedTrader: (traderId: string) => void;
  getRecoveryPhrase: () => Promise<string | null>;
  restoreFromMnemonic: (mnemonic: string) => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  const raw = kv.getString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [address, setAddress] = useState('');
  const [isNewWallet, setIsNewWallet] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [usdcBalance, setUsdcBalance] = useState(0);
  const [tokens, setTokens] = useState<WalletToken[]>([]);
  const [positions, setPositions] = useState<PaperPosition[]>([]);
  const [activities, setActivities] = useState<WalletActivity[]>([]);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedTraders, setCopiedTraders] = useState<string[]>(() =>
    readJson<string[]>(StorageKeys.copiedTraders, []),
  );

  useEffect(() => {
    let active = true;

    ensureWalletOnce()
      .then((wallet) => {
        if (!active) return;
        setAddress(wallet.address);
        setIsNewWallet(wallet.isNew);
        setReady(true);
      })
      .catch((error: unknown) => {
        console.warn('[wallet] Unable to create wallet', error);
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    kv.set(StorageKeys.copiedTraders, JSON.stringify(copiedTraders));
  }, [copiedTraders]);

  const refreshSolBalance = useCallback(async () => {
    if (!address) return;
    setIsRefreshing(true);
    const errors: string[] = [];

    const [solResult, tokensResult, positionsResult] = await Promise.allSettled([
      fetchHeliusSolBalance(address),
      fetchWalletTokens(address),
      fetchJupiterPositions(address),
    ]);

    if (solResult.status === 'fulfilled') {
      setSolBalance(solResult.value);
    } else {
      const msg =
        solResult.reason instanceof Error
          ? solResult.reason.message
          : 'Failed to load SOL balance';
      console.error('[wallet] SOL balance error:', solResult.reason);
      errors.push(`SOL balance: ${msg}`);
    }

    if (tokensResult.status === 'fulfilled') {
      setTokens(tokensResult.value);
      const usdc = tokensResult.value.find((t) => t.symbol.toUpperCase() === 'USDC');
      setUsdcBalance(usdc?.amount ?? 0);
    } else {
      const msg =
        tokensResult.reason instanceof Error
          ? tokensResult.reason.message
          : 'Failed to load wallet tokens';
      console.error('[wallet] Token Info API error:', tokensResult.reason);
      errors.push(`Tokens: ${msg}`);
    }

    if (positionsResult.status === 'fulfilled') {
      setPositions(positionsResult.value);
    } else {
      const msg =
        positionsResult.reason instanceof Error
          ? positionsResult.reason.message
          : 'Failed to load Jupiter positions';
      console.error('[wallet] Jupiter positions error:', positionsResult.reason);
      errors.push(`Positions: ${msg}`);
    }

    setWalletError(errors.length > 0 ? errors.join(' · ') : null);
    setIsRefreshing(false);
  }, [address]);

  useEffect(() => {
    if (!address) return;
    const timeout = setTimeout(() => {
      void refreshSolBalance();
    }, 0);
    return () => clearTimeout(timeout);
  }, [address, refreshSolBalance]);

  const tokensValue = useMemo(
    () => tokens.reduce((total, token) => total + token.value, 0),
    [tokens],
  );

  const positionsValue = useMemo(
    () =>
      positions.reduce(
        (total, position) =>
          total + position.shares * (position.currentPrice / 100),
        0,
      ),
    [positions],
  );

  const positionsCostBasis = useMemo(
    () => positions.reduce((total, position) => total + position.amount, 0),
    [positions],
  );

  const totalValue = tokensValue + positionsValue;
  const totalReturnPercent =
    positionsCostBasis > 0
      ? ((positionsValue - positionsCostBasis) / positionsCostBasis) * 100
      : 0;

  const summary = useMemo<PaperSummary>(
    () => ({
      cash: usdcBalance,
      positionsValue,
      totalValue,
      totalReturnPercent,
      openPositions: positions.length,
    }),
    [positions.length, positionsValue, totalReturnPercent, totalValue, usdcBalance],
  );

  const placeLivePrediction = useCallback(
    async (input: PlacePredictionInput): Promise<PredictionResult> => {
      if (!address) {
        return { ok: false, error: 'Wallet is not ready yet.' };
      }
      if (!Number.isFinite(input.amount) || input.amount < 5) {
        return {
          ok: false,
          error: 'Jupiter Prediction Markets require a $5 minimum order.',
        };
      }
      if (input.amount > usdcBalance) {
        return {
          ok: false,
          error: 'Not enough USDC in your Solana wallet.',
        };
      }
      try {
        const result = await executeJupiterPredictionTrade({
          ownerPubkey: address,
          marketId: input.marketId,
          isYes: input.side === 'YES',
          amountUsd: input.amount,
        });
        if (result.status !== 'Success') {
          return {
            ok: false,
            error: result.error ?? 'Jupiter order execution failed.',
          };
        }
        setActivities((current) => [
          {
            id: result.signature ?? makeId('act'),
            kind: 'prediction',
            title: 'On-chain prediction filled',
            subtitle: `${input.marketTitle} · ${input.outcome}`,
            amount: -input.amount,
            createdAt: Date.now(),
          },
          ...current,
        ]);
        void refreshSolBalance();
        return { ok: true, signature: result.signature ?? undefined };
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to execute Jupiter trade.';
        return { ok: false, error: message };
      }
    },
    [address, refreshSolBalance, usdcBalance],
  );

  const toggleCopiedTrader = useCallback((traderId: string) => {
    setCopiedTraders((current) =>
      current.includes(traderId)
        ? current.filter((id) => id !== traderId)
        : [...current, traderId],
    );
  }, []);

  const restoreFromMnemonic = useCallback(async (mnemonic: string) => {
    const wallet = await restoreWallet(mnemonic);
    setAddress(wallet.address);
    setIsNewWallet(false);
  }, []);

  const value = useMemo<WalletContextValue>(
    () => ({
      ready,
      address,
      isNewWallet,
      solBalance,
      usdcBalance,
      tokens,
      walletError,
      isRefreshing,
      refreshSolBalance,
      cash: usdcBalance,
      positions,
      activities,
      summary,
      copiedTraders,
      placeLivePrediction,
      toggleCopiedTrader,
      getRecoveryPhrase,
      restoreFromMnemonic,
    }),
    [
      ready,
      address,
      isNewWallet,
      solBalance,
      usdcBalance,
      tokens,
      walletError,
      isRefreshing,
      refreshSolBalance,
      positions,
      activities,
      summary,
      copiedTraders,
      placeLivePrediction,
      toggleCopiedTrader,
      restoreFromMnemonic,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
}

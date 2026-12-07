import { SecureKeys, StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { secureStore } from '@/services/secure/secureStore';
import {
  bytesToHex,
  createSolanaWallet,
  walletFromMnemonic,
} from '@/services/wallet/solanaWallet';

export const SOLANA_RPC_URL = 'https://api.devnet.solana.com';
export const SOLSCAN_URL = 'https://solscan.io';

export type WalletRecord = {
  address: string;
  createdAt: number;
  isNew: boolean;
};

/**
 * Creates the user's Solana wallet exactly once. The private key and recovery
 * phrase are written to the platform secure store (Keychain / Keystore); the
 * public address and metadata are cached in MMKV.
 */
export async function ensureWallet(): Promise<WalletRecord> {
  const existingAddress = kv.getString(StorageKeys.walletAddress);

  if (existingAddress) {
    return {
      address: existingAddress,
      createdAt: kv.getNumber(StorageKeys.walletCreatedAt) ?? Date.now(),
      isNew: false,
    };
  }

  const wallet = createSolanaWallet();
  const createdAt = Date.now();

  await secureStore.setItem(SecureKeys.walletSecret, bytesToHex(wallet.secretKey));
  await secureStore.setItem(SecureKeys.walletMnemonic, wallet.mnemonic);

  kv.set(StorageKeys.walletAddress, wallet.address);
  kv.set(StorageKeys.walletCreatedAt, createdAt);

  return { address: wallet.address, createdAt, isNew: true };
}

let walletPromise: Promise<WalletRecord> | null = null;

/** Serializes first-run creation so Strict Mode cannot mint two wallets. */
export function ensureWalletOnce(): Promise<WalletRecord> {
  if (!walletPromise) {
    walletPromise = ensureWallet();
  }
  return walletPromise;
}

export async function getRecoveryPhrase(): Promise<string | null> {
  return secureStore.getItem(SecureKeys.walletMnemonic);
}

export async function restoreWallet(mnemonic: string): Promise<WalletRecord> {
  const wallet = walletFromMnemonic(mnemonic);
  const createdAt = Date.now();

  await secureStore.setItem(SecureKeys.walletSecret, bytesToHex(wallet.secretKey));
  await secureStore.setItem(SecureKeys.walletMnemonic, wallet.mnemonic);
  kv.set(StorageKeys.walletAddress, wallet.address);
  kv.set(StorageKeys.walletCreatedAt, createdAt);

  return { address: wallet.address, createdAt, isNew: false };
}

export async function fetchSolBalance(address: string): Promise<number> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(SOLANA_RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getBalance',
        params: [address],
      }),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error('Solana RPC unavailable');

    const payload = (await response.json()) as {
      result?: { value?: number };
    };

    const lamports = payload.result?.value ?? 0;
    return lamports / 1_000_000_000;
  } finally {
    clearTimeout(timeout);
  }
}

export function solscanAccountUrl(address: string) {
  return `${SOLSCAN_URL}/account/${address}?cluster=devnet`;
}

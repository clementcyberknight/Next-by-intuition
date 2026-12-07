import { ed25519 } from '@noble/curves/ed25519.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import bs58 from 'bs58';

const HARDENED_OFFSET = 0x80000000;
const ED25519_SEED = new TextEncoder().encode('ed25519 seed');
const SOLANA_PATH = [44, 501, 0, 0];

export type DerivedWallet = {
  mnemonic: string;
  address: string;
  secretKey: Uint8Array;
  publicKey: Uint8Array;
};

/**
 * SLIP-0010 hardened derivation for Ed25519, which is the derivation scheme
 * Solana uses (`m/44'/501'/0'/0'`). Keeping this local avoids native crypto
 * polyfills and works identically on web and device.
 */
function deriveSlip10Ed25519(seed: Uint8Array, path: number[]) {
  let digest = hmac(sha512, ED25519_SEED, seed);
  let key = digest.slice(0, 32);
  let chainCode = digest.slice(32, 64);

  for (const index of path) {
    const data = new Uint8Array(37);
    data[0] = 0;
    data.set(key, 1);
    new DataView(data.buffer).setUint32(33, index + HARDENED_OFFSET, false);

    digest = hmac(sha512, chainCode, data);
    key = digest.slice(0, 32);
    chainCode = digest.slice(32, 64);
  }

  return key;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error('Invalid hex string');
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function walletFromMnemonic(mnemonic: string): DerivedWallet {
  const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');

  if (!validateMnemonic(normalized, wordlist)) {
    throw new Error('That recovery phrase is not valid.');
  }

  const seed = mnemonicToSeedSync(normalized);
  const secretKey = deriveSlip10Ed25519(seed, SOLANA_PATH);
  const publicKey = ed25519.getPublicKey(secretKey);

  return {
    mnemonic: normalized,
    address: bs58.encode(publicKey),
    secretKey,
    publicKey,
  };
}

export function createSolanaWallet(): DerivedWallet {
  const mnemonic = generateMnemonic(wordlist, 128);
  return walletFromMnemonic(mnemonic);
}

export function addressFromSecretKey(secretKeyHex: string): string {
  return bs58.encode(ed25519.getPublicKey(hexToBytes(secretKeyHex)));
}

/** A short, human-readable wallet fingerprint for profile chrome. */
export function walletInitials(address: string): string {
  if (!address) return 'IN';
  return address.slice(0, 2).toUpperCase();
}

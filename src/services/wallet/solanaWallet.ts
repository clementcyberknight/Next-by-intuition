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

/**
 * Solana tools (Phantom, the CLI, `Keypair.fromSecretKey`) expect the private
 * key as base58 over the 64-byte keypair: 32-byte seed followed by the public
 * key. This converts the stored 32-byte seed into that shape.
 */
export function privateKeyBase58FromSecretKey(secretKeyHex: string): string {
  const secret = hexToBytes(secretKeyHex);
  const publicKey = ed25519.getPublicKey(secret);
  const keypair = new Uint8Array(64);
  keypair.set(secret, 0);
  keypair.set(publicKey, 32);
  return bs58.encode(keypair);
}

/** A short, human-readable wallet fingerprint for profile chrome. */
export function walletInitials(address: string): string {
  if (!address) return 'IN';
  return address.slice(0, 2).toUpperCase();
}

/** Sign an arbitrary UTF-8 or binary message with the user's Ed25519 secret key (returns base58). */
export function signMessageWithSecretKey(
  message: string | Uint8Array,
  secretKeyHex: string,
): string {
  const bytes = typeof message === 'string' ? new TextEncoder().encode(message) : message;
  const signature = ed25519.sign(bytes, hexToBytes(secretKeyHex));
  return bs58.encode(signature);
}

function readCompactU16(bytes: Uint8Array, offset: number): { value: number; next: number } {
  let value = 0;
  let shift = 0;
  let cursor = offset;
  for (let i = 0; i < 3; i += 1) {
    const byte = bytes[cursor];
    if (byte === undefined) throw new Error('Malformed Solana transaction (compact-u16)');
    cursor += 1;
    value |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) {
      return { value, next: cursor };
    }
    shift += 7;
  }
  throw new Error('Invalid compact-u16 length in Solana transaction');
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return globalThis.btoa(binary);
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Signs a base64-encoded Solana Legacy or Versioned (v0) transaction directly
 * on-device using the user's Ed25519 secret key. Zero Node/Buffer polyfills required.
 */
export function signSolanaTransactionBase64(
  unsignedTxBase64: string,
  secretKeyHex: string,
): string {
  const secretKey = hexToBytes(secretKeyHex);
  const publicKey = ed25519.getPublicKey(secretKey);
  const txBytes = base64ToBytes(unsignedTxBase64);

  const { value: numSignatures, next: sigStart } = readCompactU16(txBytes, 0);
  const messageOffset = sigStart + numSignatures * 64;
  if (messageOffset >= txBytes.length) {
    throw new Error('Malformed Solana transaction (missing message)');
  }

  const messageBytes = txBytes.subarray(messageOffset);
  const isVersioned = (messageBytes[0] & 0x80) !== 0;
  const headerOffset = isVersioned ? 1 : 0;
  const numRequiredSignatures = messageBytes[headerOffset];
  const accountKeysOffset = headerOffset + 3;
  const { value: numAccountKeys, next: keysStart } = readCompactU16(
    messageBytes,
    accountKeysOffset,
  );

  let signerIndex = -1;
  const limit = Math.min(numRequiredSignatures, numAccountKeys, numSignatures);
  for (let i = 0; i < limit; i += 1) {
    const start = keysStart + i * 32;
    const keySlice = messageBytes.subarray(start, start + 32);
    if (bytesEqual(keySlice, publicKey)) {
      signerIndex = i;
      break;
    }
  }

  if (signerIndex < 0) {
    throw new Error('Wallet public key is not a required signer on this transaction');
  }

  const signature = ed25519.sign(messageBytes, secretKey);
  const signed = new Uint8Array(txBytes);
  signed.set(signature, sigStart + signerIndex * 64);
  return bytesToBase64(signed);
}

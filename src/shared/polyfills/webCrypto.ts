import { getRandomValues, randomUUID } from 'expo-crypto';

/**
 * Hermes — React Native's JavaScript engine — does not implement the Web Crypto
 * API, so `globalThis.crypto` is undefined on iOS and Android. `@noble/hashes`
 * (which `@scure/bip39` uses to mint the recovery phrase) calls
 * `globalThis.crypto.getRandomValues` and throws
 * `crypto.getRandomValues must be defined` when the global is missing, which
 * makes wallet creation fail.
 *
 * MetaMask mobile solves this the same way in its `shim.js`: it installs
 * `react-native-get-random-values` plus `react-native-quick-crypto`'s
 * `getRandomValues`/`randomUUID` onto `global.crypto` before the app entry
 * loads. We use `expo-crypto`, whose equivalents are already backed by the
 * platform CSPRNG (`SecRandomCopyBytes` on iOS, `java.security.SecureRandom` on
 * Android) and ship with Expo Go.
 *
 * Loaded first from the root `index.js`, before `expo-router/entry`, so no
 * wallet code can run ahead of it. On web the browser implementation already
 * satisfies the API, so it is left untouched (also avoids `expo-crypto`'s web
 * implementation delegating back into a global that would point at itself).
 */
const scope = globalThis as unknown as {
  crypto?: {
    getRandomValues?: typeof getRandomValues;
    randomUUID?: typeof randomUUID;
  };
};

if (typeof scope.crypto?.getRandomValues !== 'function') {
  scope.crypto = {
    ...scope.crypto,
    getRandomValues,
    randomUUID,
  };
}

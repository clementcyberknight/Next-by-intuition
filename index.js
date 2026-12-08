// Polyfills run before any app module is evaluated. This mirrors MetaMask
// mobile's `shim.js`, which installs its crypto shims ahead of the app entry.
// Hermes has no Web Crypto API; without this, `@noble/hashes` throws
// "crypto.getRandomValues must be defined" while creating the wallet.
import './src/shared/polyfills/webCrypto';

// Register the Expo Router entry last so the polyfill above is in place first.
import 'expo-router/entry';

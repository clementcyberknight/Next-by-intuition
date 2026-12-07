# Next

A mobile prediction market with a copy-trading reels feed. The brand system is **electric blue `#0052FF`, white, and black**, built with Expo Router, TypeScript, FlashList, MMKV, and a locally generated Solana wallet.

> **Next** is a product prototype. Prediction balances are practice money. The Solana wallet and address are real, generated on-device and stored behind the platform secure enclave.

## What is in the app

- **Reels** - full-screen, paged trader feed with a copy-trade CTA, likes, saves, comments, and a Friends subset.
- **Comments** - threaded comment sheet with creator highlights, pinned comments, replies, likes, sorting, and an auto-growing composer. Dismiss it by dragging the handle down or tapping outside.
- **Wallet** - Otaku Seeker wallet layout: profile header, copy address, history, balance card, Receive/Send/Swap, Positions/Tokens tabs, and a separate activity history.
- **History** - filterable wallet activity for predictions, copy profits, rewards, and withdrawals.
- **Predict** - live markets, category filters, crypto movers, multi-outcome cards, probability charts, and a functional prediction order sheet.
- **Leaderboard** - friends/global scopes, podium, rank card, 24h/7d/30d periods, copy-trader sheets, and persisted copy state.
- **Profile** - focused social trader profile with avatar, handle, followers, win rate, portfolio, 30-day P&L, and rank.

## Stack

| Area         | Choice                                                                     |
| ------------ | -------------------------------------------------------------------------- |
| Runtime      | Expo SDK 58 / React Native 0.88                                            |
| Routing      | Expo Router file-based routes in `src/app`                                 |
| UI           | Custom black-first design system with Onest + Rubik (the Otaku typefaces)  |
| Icons        | `iconoir-react-native` only                                                |
| Lists        | `@shopify/flash-list`                                                      |
| Fast storage | `react-native-mmkv` (native) with a `localStorage` web preview adapter     |
| Secrets      | `expo-secure-store` (Keychain / Android Keystore) with a web-only fallback |
| Wallet       | BIP-39 + SLIP-0010 Ed25519 derivation (`m/44'/501'/0'/0'`), base58 address |
| Charts       | `react-native-svg`                                                         |

## Navigation

The tab bar follows the old Otaku app rather than the floating-island style:

1. **Reels**
2. **Wallet**
3. **Predict**
4. **Ranks**
5. **Profile**

The active tab expands to reveal its label with a blue-tinted active surface. Profile uses the live avatar, and the bar is docked edge-to-edge at the bottom.

## Run it

```sh
bun install
bunx expo start
```

For the web preview:

```sh
bunx expo start --web
```

For a device build (MMKV, Nitro, and SecureStore are native modules, so Expo Go is not enough):

```sh
bunx expo run:android
# or
bunx expo run:ios
```

Quality checks:

```sh
bun run typecheck
bun run lint
bunx expo-doctor
bunx expo export --platform web
```

## Wallet security

1. On first launch, the app creates a 12-word English BIP-39 recovery phrase.
2. The phrase is converted to an Ed25519 Solana key using SLIP-0010 hardened derivation at `m/44'/501'/0'/0'`.
3. The 32-byte signing key and recovery phrase are written to `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY` on iOS).
4. Only the public address and non-secret app data are persisted in MMKV.
5. The recovery phrase is only rendered on the backup screen after the user explicitly reveals it.

The generated address is displayed on the wallet and receive screens and opens on Solscan devnet. No private key material is logged.

## Folder structure

```
src/
  app/                 # Expo Router routes only
    (app)/
      (tabs)/          # reels, wallet, predict, leaderboard, profile
      market/[id].tsx
      history.tsx
      withdraw.tsx
      receive.tsx
      send.tsx
      swap.tsx
      backup.tsx
  design/              # foundations and reusable UI primitives
  features/
    reels/
    predict/
    leaderboard/
    wallet/
    profile/
  services/
    storage/           # MMKV native + web adapters
    secure/            # SecureStore native + web adapters
    wallet/            # key derivation, persistence, RPC balance
  shared/
    providers/         # wallet state, toast state
    data/              # bundled images
    utils/             # formatting, haptics
```

## Notes

- Prices, traders, markets, and token holdings are seeded demo data so the flows are usable immediately.
- The SOL balance is fetched from Solana devnet on wallet open; a new wallet starts at 0 SOL.
- To try predictions, use the play balance. The order sheet updates cash, positions, activity, and portfolio value.
- Withdrawals are reachable from the available-balance card at the bottom of the wallet's Positions tab.
- Replace `SOLANA_RPC_URL` in `src/services/wallet/walletService.ts` with a dedicated RPC endpoint before production.

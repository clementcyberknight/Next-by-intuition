# Next

**Trade what happens next.**

Next is a mobile-first prediction market where the feed _is_ the market. Scroll short videos from real traders, open the live market behind any post, and take the other side in one tap. Every account gets a real Solana wallet the moment the app opens — no seed-phrase setup, no browser extension, no separate wallet app.

Built for a hackathon with **Expo + React Native** on the client, **Bun + Postgres** on the server, and **Jupiter Prediction Markets** on Solana.

> **Hackathon build.** Trades are real and settle on-chain, so use small amounts only. This is a prototype, not audited, and not financial advice.

---

## Screenshots

| Onboarding | Reels Feed | Predict Markets |
| :---: | :---: | :---: |
| <img src="./assets/screen/photo_2_2026-12-09_00-42-33.jpg" alt="Onboarding" width="240" /> | <img src="./assets/screen/photo_5_2026-12-09_00-42-33.jpg" alt="Reels Feed" width="240" /> | <img src="./assets/screen/photo_3_2026-12-09_00-42-33.jpg" alt="Predict Markets" width="240" /> |

| Market Detail | Trade Sheet | Profile |
| :---: | :---: | :---: |
| <img src="./assets/screen/photo_6_2026-12-09_00-42-33.jpg" alt="Market Detail" width="240" /> | <img src="./assets/screen/photo_4_2026-12-09_00-42-33.jpg" alt="Trade Sheet" width="240" /> | <img src="./assets/screen/photo_1_2026-12-09_00-42-33.jpg" alt="Profile" width="240" /> |

---

## The problem

Prediction markets are one of the most interesting primitives in crypto, but they are still built like trading terminals:

- **Discovery is broken.** Markets are rows in a table. Nothing tells you _why_ a market exists or who is on the other side.
- **Copying is manual.** Following a good trader means screenshots, group chats and "I'm in at 42¢" messages.
- **Wallets are friction.** Seed phrases, extensions, network switching and gas tokens kill the first five minutes.

## The product

Next collapses discovery, conviction and execution into one vertical feed:

- **Reels are the discovery layer.** Creators post short videos and attach a live YES/NO market to a reel. Viewers see the market, its probability, and the trade card in the same frame.
- **One tap to a position.** The trade sheet quotes the market, builds a Jupiter order, signs it with the on-device wallet, and settles on Solana.
- **A wallet that just exists.** A 12-word BIP-39 phrase is generated on first launch, derived to an Ed25519 key, and stored in the platform secure enclave. The user gets a real Solana address with Receive / Send / Swap.
- **Copy-trade discovery.** Follow traders, see their calls in the feed, and jump into the same market with your own size.
- **Creator economy.** Anyone can record or upload a reel, link a market, and let the audience trade the take.

## Feature tour

| Area                       | What it does                                                                                                           | Status  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------- |
| **Reels**                  | Full-screen vertical feed from the backend, with likes, saves, comments, threaded replies, search and a Friends subset | Live    |
| **Trade from a reel**      | Every linked reel shows a trade card that deep-links into the market sheet                                             | Live    |
| **Predict**                | Jupiter Prediction markets: trending, search, categories, probability charts, multi-outcome cards, order sheet         | Live    |
| **Wallet**                 | On-device Solana wallet, copy address, QR receive, Send, Swap, Positions/Tokens tabs, USDC + SOL balances              | Live    |
| **History**                | Filterable activity: predictions, payouts, rewards, transfers, grouped by date                                         | Live    |
| **Create a reel**          | Camera or library → caption + hashtags → optional market link → upload → backend transcode → publish                   | Live    |
| **Onboarding**             | Intro slides with photo hero, first-run username claim with live availability check                                    | Live    |
| **Profile**                | Handle, avatar, followers/following, P&L and volume, video grid, edit profile with R2 avatar upload                    | Live    |
| **Leaderboard**            | Jupiter trader leaderboards (24h/7d/30d), podium, rank card, copy-trader sheets                                        | Live    |
| **Support**                | Contact support and feature requests stored in the backend                                                             | Live    |
| **Automated copy-trading** | Mirror every fill of a trader automatically                                                                            | Roadmap |

## How a session works

1. **Launch.** The app generates the wallet once (BIP-39 → SLIP-0010 Ed25519 at `m/44'/501'/0'/0'`), stores the secret in `expo-secure-store`, and signs in to the backend with Sign-In-With-Solana (SIWS), receiving a JWT.
2. **Onboard.** The user picks a username; availability is checked live against the backend, then claimed with `POST /me/onboarding`.
3. **Scroll.** The reel feed comes from the backend. Reels with a linked market surface a trade card.
4. **Trade.** The backend asks Jupiter for an unsigned order, the app signs it locally, the backend submits it to Jupiter, and the position appears in the wallet.
5. **Track.** Positions, fills and payouts come from Jupiter; balances and token holdings come from the token-data service; the activity screen merges both by date.
6. **Create.** Record or pick a video, write a caption with `#hashtags`, optionally attach a Jupiter market, and publish. The app uploads straight to Cloudflare R2 with a presigned URL; the backend transcodes and publishes the reel.

## Architecture

```
┌────────────────────────────┐        ┌────────────────────────────────────┐
│  Expo / React Native app   │        │  next-backend (Bun, port 3000)     │
│                            │        │                                    │
│  Expo Router               │ HTTPS  │  SIWS auth (JWT)                   │
│  Reanimated / FlashList    │◄──────►│  Jupiter proxy (prediction + swap)  │
│  MMKV (cache)              │        │  Feed / profiles / social / ranks   │
│  SecureStore (keys)        │        │  R2 presign + media jobs (ffmpeg)   │
│                            │        │  BullMQ queue (Redis, optional)     │
│  Local signing (Ed25519)   │        │  Drizzle + Postgres (or PGlite)     │
└───────────┬────────────────┘        └───────────────┬────────────────────┘
            │                                         │
            │ direct fetch                            ├──► Jupiter Prediction API / Swap
            ▼                                         ├──► Cloudflare R2 (video + avatars)
┌────────────────────────────┐                        ├──► Solana RPC
│  token-data service        │                        └──► Postgres
│  /api/wallet/positions     │
│  /api/helius/balance       │
│  /api/helius/history       │
└────────────────────────────┘
```

**Keys never leave the device.** The backend builds transactions but never receives a private key; the app signs locally and returns only the signed transaction.

## Stack

| Layer             | Choice                                                                   |
| ----------------- | ------------------------------------------------------------------------ |
| Mobile runtime    | Expo SDK 58, React Native 0.88, TypeScript                               |
| Navigation        | Expo Router (`src/app`)                                                  |
| UI                | Custom black-first design system, electric blue `#0052FF`, Onest + Rubik |
| Lists / motion    | `@shopify/flash-list`, Reanimated 4, Worklets                            |
| Storage           | `react-native-mmkv` for cache/state, `expo-secure-store` for secrets     |
| Wallet            | `@noble/curves`, `@noble/hashes`, `@scure/bip39`, `bs58` — all on-device |
| Camera / media    | `expo-camera`, `expo-image-picker`, `expo-video`                         |
| Charts            | `react-native-svg`                                                       |
| Backend runtime   | Bun (`Bun.serve`, Bun S3, `Bun.spawn`)                                   |
| Backend framework | Lightweight typed router in `src/http`, Zod validation                   |
| Database          | Postgres (production) or embedded PGlite (dev), Drizzle ORM              |
| Auth              | Sign-In-With-Solana challenge/verify, JWT sessions                       |
| Jobs / media      | BullMQ + Redis (optional), ffmpeg/ffprobe transcode pipeline             |
| Storage           | Cloudflare R2 (private raw bucket + public processed bucket)             |
| Markets           | Jupiter Prediction Markets + Jupiter Swap                                |

## Repositories

| Repo                                                                           | Description                                         |
| ------------------------------------------------------------------------------ | --------------------------------------------------- |
| [`Next-by-intuition`](https://github.com/clementcyberknight/Next-by-intuition) | This repository — the Expo mobile app               |
| [`next-backend`](https://github.com/clementcyberknight/next-backend)           | Bun API, database schema/migrations, media pipeline |

---

## Run it

### Prerequisites

| Tool                                  | Needed for                              |
| ------------------------------------- | --------------------------------------- |
| **Bun ≥ 1.3**                         | installs, scripts                       |
| **Node ≥ 20**                         | Expo CLI / Metro tooling                |
| **Android Studio** (or macOS + Xcode) | native dev build and emulator/simulator |

> **Expo Go will not run this app.** MMKV, Nitro modules, SecureStore and Camera are native. Use a development build (`expo run:android` / `expo run:ios`).

### Mobile app

```bash
cd Next
bun install
cp .env.example .env
```

```env
# Backend API URL
EXPO_PUBLIC_API_URL=https://next-backend-production-560f4af5.up.railway.app

# Companion token-data service (balances, holdings, history)
EXPO_PUBLIC_TOKEN_INFO_API_URL=https://your-token-service.example.com

# Solana RPC used by the wallet service
EXPO_PUBLIC_SOLANA_RPC_URL=https://api.mainnet.solana.com
```

Build and launch:

```bash
bunx expo run:android      # or: bun run android
# macOS: bunx expo run:ios
```

For the web preview (UI only — no camera or secure native storage):

```bash
bunx expo start --web
```

`EXPO_PUBLIC_*` values are inlined at build time — changing them requires a rebuild, not just a reload.

The first time you open **Create**, Android asks for camera and microphone access. If you deny permanently, the screen offers **Open Settings**.

### Troubleshooting

| Symptom                                       | Fix                                                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Camera screen never leaves "Record your take" | Rebuild the native app (`expo run:android`) after app config changes; the mic permission is added by the expo-camera config plugin |
| `Cannot find native module`                   | You are on Expo Go or an old dev build — rebuild                                                                                   |
| Wallet screens show 0 / errors                | `EXPO_PUBLIC_TOKEN_INFO_API_URL` is missing or unreachable                                                                         |

---

## What is real vs demo

| Real                                                           | Seeded / demo                                          |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| Solana wallet generation, storage and signing                  | Bot profiles, reels and markets created by `seed:mock` |
| Jupiter prediction orders, positions, fills and payouts        | Some placeholder bios and handles                      |
| Jupiter swaps and transfers                                    | Demo leaderboard personas from the mock source         |
| USDC and SOL balances via the token-data service               |                                                        |
| SIWS authentication and JWT sessions                           |                                                        |
| Profiles, follows, comments, likes                             |                                                        |
| Reel upload → R2 → ffmpeg transcode → feed                     |                                                        |
| Username availability + claim, avatar uploads, support tickets |                                                        |

Known gaps: automated copy-trading, push notifications, fiat on-ramp, market dispute/resolution tooling (markets are resolved by their creator only — there is no admin override), iOS App Store release, analytics.

## Security model

1. A 12-word BIP-39 phrase is generated on first launch and derived to an Ed25519 key at `m/44'/501'/0'/0'`.
2. The 32-byte signing key and phrase live in `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY` on iOS); MMKV only stores the public address and cache.
3. The recovery phrase is only rendered after an explicit reveal on the backup screen; copied secrets are cleared from the clipboard after 60 seconds.
4. Transactions are built by the backend but **signed on the device**; the backend never sees a private key.
5. Sessions use a SIWS challenge signed by the wallet, exchanged for a JWT session token.
6. No private key material is logged.

This is a hackathon prototype — not audited, and mainnet trades are irreversible. Use amounts you are comfortable losing.

## Project structure

```
src/
  app/                    # Expo Router routes only
    (app)/
      (tabs)/             # reels, wallet, predict, ranks, profile
      market/[id].tsx
      create.tsx          # camera → composer → publish
      send.tsx swap.tsx receive.tsx withdraw.tsx
      history.tsx manage.tsx edit-profile.tsx support.tsx
      username.tsx onboarding.tsx backup.tsx
  design/                 # foundations + reusable UI primitives
  features/
    reels/                # feed, cards, comments, composer
    predict/              # markets, charts, order sheet
    wallet/               # balances, send/swap/withdraw, history
    leaderboard/
    profile/
    onboarding/
  services/
    api/                  # backend + token-data clients
    storage/              # MMKV native + web adapters
    secure/               # SecureStore native + web adapters
    wallet/               # key derivation, signing, RPC helpers
  shared/
    providers/            # wallet + toast context
    polyfills/            # Web Crypto for Hermes
    utils/
```

Backend layout (see its README for detail): `src/api/routes` (auth, feed, markets, social, uploads, jupiter, support), `src/services`, `src/store`, `src/db` (Drizzle schema + migrations), `src/pipeline` (upload → ffmpeg → R2), `src/jobs` (BullMQ / in-process).

## Scripts

```bash
bun start            # expo start
bun run android      # native build + install
bun run ios
bun run web
bun run typecheck
bun run lint
```

## Roadmap

- Automated copy-trading: mirror a trader's fills with per-user risk limits.
- Push notifications for fills, resolutions and followed traders.
- Resolution and dispute tooling so markets do not depend on a single creator.
- Fiat on-ramp and gas abstraction for first-time users.
- iOS release, deep links, share cards and a public web market page.
- Realtime odds via websockets and richer creator analytics.

## Team

- **Clement Akhimien** — mobile, backend, product — [@clementcyberknight](https://github.com/clementcyberknight)
- **Google Neon** — contributor

## License

MIT — see [LICENSE](LICENSE).

export const StorageKeys = {
  walletAddress: 'next.wallet.address',
  walletCreatedAt: 'next.wallet.createdAt',
  paperBalance: 'next.paper.balance',
  paperPositions: 'next.paper.positions',
  activity: 'next.wallet.activity',
  profileName: 'next.profile.name',
  profileHandle: 'next.profile.handle',
  copiedTraders: 'next.traders.copied',
  hasSeenIntro: 'next.intro.seen',
  settings: 'next.settings',
  pushNotifications: 'next.settings.pushNotifications',
} as const;

export const SecureKeys = {
  walletSecret: 'next.wallet.secret.v1',
  walletMnemonic: 'next.wallet.mnemonic.v1',
} as const;

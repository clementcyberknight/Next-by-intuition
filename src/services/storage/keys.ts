export const StorageKeys = {
  walletAddress: 'next.wallet.address',
  walletCreatedAt: 'next.wallet.createdAt',
  authToken: 'next.auth.token',
  activity: 'next.wallet.activity',
  profileName: 'next.profile.name',
  profileHandle: 'next.profile.handle',
  copiedTraders: 'next.traders.copied',
  hasSeenIntro: 'next.intro.seen',
  usernameChosen: 'next.username.chosen',
  settings: 'next.settings',
  pushNotifications: 'next.settings.pushNotifications',
  confirmBeforeReveal: 'next.settings.confirmBeforeReveal',
  clearClipboard: 'next.settings.clearClipboard',
  seedBackedUp: 'next.wallet.seedBackedUp',
} as const;

export const SecureKeys = {
  walletSecret: 'next.wallet.secret.v1',
  walletMnemonic: 'next.wallet.mnemonic.v1',
} as const;

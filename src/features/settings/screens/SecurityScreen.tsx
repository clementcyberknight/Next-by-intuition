import { useRouter } from 'expo-router';
import { Key, Lock, Wallet } from 'iconoir-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { ScreenHeader } from '@/design/components/ScreenHeader';
import { ConfirmDialog } from '@/features/settings/components/ConfirmDialog';
import {
  SettingsDivider,
  SettingsRow,
  SettingsSectionLabel,
} from '@/features/settings/components/SettingsRow';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { isSeedBackedUp } from '@/services/wallet/walletService';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { shortAddress } from '@/shared/utils/format';
import { copySecret } from '@/shared/utils/secrets';

type RevealTarget = 'phrase' | 'key' | null;

export function SecurityScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { address } = useWallet();
  const [backedUp] = useState(isSeedBackedUp);
  const [confirmBeforeReveal, setConfirmBeforeReveal] = useState(
    () => kv.getBoolean(StorageKeys.confirmBeforeReveal) ?? true
  );
  const [clearClipboard, setClearClipboard] = useState(
    () => kv.getBoolean(StorageKeys.clearClipboard) ?? true
  );
  const [target, setTarget] = useState<RevealTarget>(null);

  const go = (next: Exclude<RevealTarget, null>) => {
    router.push((next === 'phrase' ? '/(app)/backup' : '/(app)/settings/private-key') as never);
  };

  const request = (next: Exclude<RevealTarget, null>) => {
    if (confirmBeforeReveal) setTarget(next);
    else go(next);
  };

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <ScreenHeader title="Security & privacy" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <SettingsSectionLabel>Wallet</SettingsSectionLabel>

        <SettingsRow
          icon={<Key width={22} height={22} color={palette.white} strokeWidth={1.7} />}
          title="Reveal recovery phrase"
          description="The 12 words that control this wallet"
          warning={backedUp ? undefined : 'Not backed up yet'}
          onPress={() => request('phrase')}
        />
        <SettingsRow
          icon={<Lock width={22} height={22} color={palette.white} strokeWidth={1.7} />}
          title="Export private key"
          description="Base58 keypair for other Solana wallets"
          onPress={() => request('key')}
        />
        <SettingsRow
          icon={<Wallet width={22} height={22} color={palette.white} strokeWidth={1.7} />}
          title="Wallet address"
          description={shortAddress(address, 6)}
          showChevron={false}
          right={<AppText style={styles.copyLabel}>Copy</AppText>}
          onPress={() => {
            void copySecret(address);
            showToast('Address copied');
          }}
        />

        <SettingsDivider />

        <SettingsSectionLabel>Reveal rules</SettingsSectionLabel>

        <SettingsRow
          title="Confirm before revealing"
          description="Ask for confirmation every time a secret is shown"
          showChevron={false}
          right={
            <Switch
              value={confirmBeforeReveal}
              onValueChange={(value) => {
                setConfirmBeforeReveal(value);
                kv.set(StorageKeys.confirmBeforeReveal, value);
              }}
              trackColor={{ false: 'rgba(255,255,255,0.16)', true: palette.primary }}
              thumbColor={palette.white}
              ios_backgroundColor="rgba(255,255,255,0.16)"
            />
          }
        />
        <SettingsRow
          title="Clear clipboard after copy"
          description="Wipe a copied secret from the clipboard after a minute"
          showChevron={false}
          right={
            <Switch
              value={clearClipboard}
              onValueChange={(value) => {
                setClearClipboard(value);
                kv.set(StorageKeys.clearClipboard, value);
              }}
              trackColor={{ false: 'rgba(255,255,255,0.16)', true: palette.primary }}
              thumbColor={palette.white}
              ios_backgroundColor="rgba(255,255,255,0.16)"
            />
          }
        />

        <View style={styles.note}>
          <AppText style={styles.noteText}>
            Secrets are stored in the device Keychain / Keystore, never in the app database, and are
            never sent to a server. Next support will never ask for them.
          </AppText>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={target !== null}
        title={target === 'key' ? 'Export private key?' : 'Reveal recovery phrase?'}
        message={
          target === 'key'
            ? 'Your private key can sign anything for this wallet. Make sure nobody is watching your screen and never paste it into a site.'
            : 'Anyone with these 12 words can take everything in your wallet. Make sure nobody is watching your screen.'
        }
        confirmLabel={target === 'key' ? 'Export key' : 'Reveal'}
        destructive
        onCancel={() => setTarget(null)}
        onConfirm={() => {
          const next = target;
          setTarget(null);
          if (next) go(next);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingBottom: 40,
  },
  copyLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: palette.primaryLight,
  },
  note: {
    marginTop: 20,
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  noteText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: palette.textSecondary,
  },
});

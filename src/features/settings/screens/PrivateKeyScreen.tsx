import { BlurTargetView, BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { InfoCircle, Xmark } from 'iconoir-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { getPrivateKeyBase58 } from '@/services/wallet/walletService';
import { useToast } from '@/shared/providers/ToastProvider';
import { copySecret } from '@/shared/utils/secrets';

const MASK = '••••••••••••••••••••••••••••••••••••••••••••••••';

export function PrivateKeyScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [key, setKey] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleAction = async () => {
    if (loading) return;

    if (revealed && key) {
      await copySecret(key);
      setCopied(true);
      showToast('Private key copied');
      setTimeout(() => setCopied(false), 2000);
      return;
    }

    setLoading(true);
    try {
      const value = await getPrivateKeyBase58();
      if (!value) {
        showToast('Private key unavailable', 'error');
        return;
      }
      setKey(value);
      setRevealed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppScreen edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(app)/settings/security' as never);
          }}
          style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
        >
          <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.contentTop}>
          <BlurTargetView ref={cardRef} style={styles.keyCard}>
            <AppText style={styles.keyText} selectable={revealed}>
              {revealed && key ? key : MASK}
            </AppText>

            {!revealed && !loading ? (
              <BlurView
                blurTarget={cardRef}
                blurMethod="dimezisBlurViewSdk31Plus"
                intensity={24}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
          </BlurTargetView>

          <View style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <InfoCircle width={20} height={20} color={palette.black} strokeWidth={1.9} />
              <AppText style={styles.warningTitle}>Never share your private key</AppText>
            </View>
            <AppText style={styles.warningText}>
              This key signs everything for this wallet — it is the same authority as your recovery
              phrase. Next support will never ask for it.
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Copy private key' : 'Show private key'}
          onPress={() => void handleAction()}
          disabled={loading}
          style={({ pressed }) => [
            styles.action,
            revealed ? styles.actionCopy : styles.actionShow,
            loading && styles.actionBusy,
            pressed && styles.pressed,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={palette.white} />
          ) : (
            <AppText style={styles.actionText}>
              {copied ? 'Copied' : revealed ? 'Copy private key' : 'Show private key'}
            </AppText>
          )}
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'flex-start',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    justifyContent: 'space-between',
    gap: 20,
  },
  contentTop: {
    width: '100%',
    gap: 28,
  },
  keyCard: {
    width: '100%',
    minHeight: 148,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: palette.surfaceSoft,
    padding: 20,
    justifyContent: 'center',
  },
  keyText: {
    fontFamily: Fonts.mono,
    fontSize: 13,
    lineHeight: 21,
    letterSpacing: 0.2,
    color: palette.white,
  },
  warningCard: {
    width: '100%',
    backgroundColor: palette.orange,
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  warningTitle: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 14,
    lineHeight: 19,
    color: palette.black,
  },
  warningText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(26,26,26,0.86)',
  },
  action: {
    width: '100%',
    height: 62,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionShow: {
    backgroundColor: palette.primary,
  },
  actionCopy: {
    backgroundColor: palette.surfaceSoft,
  },
  actionBusy: {
    opacity: 0.7,
  },
  actionText: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: palette.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

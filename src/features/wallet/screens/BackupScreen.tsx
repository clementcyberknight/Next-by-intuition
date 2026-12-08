import { BlurTargetView, BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { InfoCircle, Xmark } from 'iconoir-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { markSeedBackedUp } from '@/services/wallet/walletService';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';
import { copySecret } from '@/shared/utils/secrets';

/** A secret phrase is always 12 words, so the locked grid is always 12 pills. */
const MASKED_WORDS = Array.from({ length: 12 }, () => '••••');

export function BackupScreen() {
  const router = useRouter();
  const { getRecoveryPhrase } = useWallet();
  const { showToast } = useToast();
  const gridRef = useRef<ComponentRef<typeof View>>(null);
  const [words, setWords] = useState<string[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const visibleWords = revealed && words ? words : MASKED_WORDS;

  const handleAction = async () => {
    if (loading) return;

    if (revealed && words) {
      await copySecret(words.join(' '));
      setCopied(true);
      showToast('Secret phrase copied');
      setTimeout(() => setCopied(false), 2000);
      return;
    }

    setLoading(true);
    try {
      const phrase = await getRecoveryPhrase();
      if (!phrase) {
        showToast('Secret phrase unavailable', 'error');
        return;
      }
      setWords(phrase.trim().split(/\s+/));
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
            else router.replace('/(app)/(tabs)' as never);
          }}
          style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
        >
          <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.contentTop}>
          <BlurTargetView ref={gridRef} style={styles.gridWrap}>
            <View style={styles.grid}>
              {visibleWords.map((word, index) => (
                <View key={`${word}-${index}`} style={styles.wordPill}>
                  <AppText style={styles.wordIndex}>{index + 1}.</AppText>
                  <AppText style={styles.wordText} numberOfLines={1}>
                    {word}
                  </AppText>
                </View>
              ))}
            </View>

            {!revealed && !loading ? (
              <BlurView
                blurTarget={gridRef}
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
              <AppText style={styles.warningTitle}>Never share your secret phrase</AppText>
            </View>
            <AppText style={styles.warningText}>
              Anyone with these 12 words can take everything in your wallet. Next support will never
              ask for them.
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Copy secret phrase' : 'Show secret phrase'}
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
              {copied ? 'Copied' : revealed ? 'Copy secret phrase' : 'Show secret phrase'}
            </AppText>
          )}
        </Pressable>

        {revealed ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mark recovery phrase as backed up"
            onPress={() => {
              markSeedBackedUp();
              showToast('Backup confirmed');
              if (router.canGoBack()) router.back();
            }}
            style={({ pressed }) => [styles.savedAction, pressed && styles.pressed]}
          >
            <AppText style={styles.savedActionText}>I&apos;ve written it down</AppText>
          </Pressable>
        ) : null}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  contentTop: {
    width: '100%',
    alignItems: 'center',
    gap: 36,
  },
  gridWrap: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  wordPill: {
    width: '32%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: palette.surfaceSoft,
  },
  wordIndex: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.42)',
  },
  wordText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    color: palette.white,
    flexShrink: 1,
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
  savedAction: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  savedActionText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 19,
    color: palette.primaryLight,
  },
  pressed: {
    opacity: 0.85,
  },
});

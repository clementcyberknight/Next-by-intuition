import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { Check, ClockRotateRight, Copy } from 'iconoir-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { useToast } from '@/shared/providers/ToastProvider';
import { AvatarImages } from '@/shared/data/images';
import { selectionFeedback } from '@/shared/utils/feedback';

type WalletHeaderProps = {
  address: string;
  onOpenHistory: () => void;
};

/** Seeker wallet header: profile, copy address, history. */
export function WalletHeader({ address, onOpenHistory }: WalletHeaderProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const copyAddress = async () => {
    await Clipboard.setStringAsync(address);
    selectionFeedback();
    setCopied(true);
    showToast('Wallet address copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/(app)/(tabs)/profile' as never)}
          style={({ pressed }) => [styles.profilePill, pressed && styles.pressed]}
        >
          <Avatar source={AvatarImages.you} size={30} />
          <AppText style={styles.username}>nova</AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copy wallet address"
          onPress={copyAddress}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          {copied ? (
            <Check width={21} height={21} color={palette.primary} strokeWidth={2} />
          ) : (
            <Copy width={21} height={21} color="rgba(255, 255, 255, 0.40)" strokeWidth={1.8} />
          )}
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Transaction history"
        onPress={onOpenHistory}
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <ClockRotateRight
          width={21}
          height={21}
          color="rgba(255, 255, 255, 0.40)"
          strokeWidth={1.8}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 16,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profilePill: {
    height: 47,
    borderRadius: 24,
    paddingLeft: 7,
    paddingRight: 13,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  username: {
    fontFamily: Fonts.displayRegular,
    fontSize: 18,
    lineHeight: 21,
    color: palette.white,
  },
  iconButton: {
    width: 47,
    height: 47,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
});

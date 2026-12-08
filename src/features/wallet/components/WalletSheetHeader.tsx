import { Xmark } from 'iconoir-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type WalletSheetHeaderProps = {
  title: string;
  onClose: () => void;
};

/** Title pill on the left, circular close on the right — the sheet header. */
export function WalletSheetHeader({ title, onClose }: WalletSheetHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titlePill}>
        <AppText style={styles.titleText}>{title}</AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Close ${title.toLowerCase()}`}
        onPress={onClose}
        style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
      >
        <Xmark width={18} height={18} color={palette.white} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  titlePill: {
    height: 45,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 18,
    lineHeight: 21,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
});

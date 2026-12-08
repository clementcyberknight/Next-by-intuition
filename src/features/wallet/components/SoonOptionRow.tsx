import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type SoonOptionRowProps = {
  label: string;
  leading?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Pill row with a "Soon" badge — features that aren't live yet. */
export function SoonOptionRow({ label, leading, onPress, style }: SoonOptionRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.container, style, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.leftGroup}>
        {leading}
        <AppText style={styles.label}>{label}</AppText>
      </View>

      <View style={styles.soonBadge}>
        <AppText style={styles.soonText}>Soon</AppText>
      </View>
    </Pressable>
  );
}

export function SoonCheckbox({ enabled }: { enabled: boolean }) {
  return (
    <View style={[styles.checkbox, enabled && styles.checkboxActive]}>
      {enabled ? <View style={styles.checkboxInner} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 58,
    backgroundColor: palette.surface,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 15,
    lineHeight: 18,
  },
  soonBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
  },
  soonText: {
    color: palette.white,
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: palette.primary,
  },
  checkboxInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});

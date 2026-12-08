import { NavArrowRight } from 'iconoir-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type SettingsRowProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  /** Red notice under the title, e.g. "Back up your wallet". */
  warning?: string;
  right?: ReactNode;
  danger?: boolean;
  showChevron?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
};

/**
 * The settings drawer row: leading icon, title (plus optional description and
 * warning), trailing chevron or control. 12/16 padding, 16px icon gap.
 */
export function SettingsRow({
  icon,
  title,
  description,
  warning,
  right,
  danger = false,
  showChevron = true,
  style,
  onPress,
}: SettingsRowProps) {
  return (
    <Pressable
      accessibilityRole={right ? undefined : 'button'}
      accessibilityLabel={title}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.root, style, pressed && onPress ? styles.pressed : null]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}

      <View style={styles.body}>
        <AppText style={[styles.title, danger && styles.dangerTitle]}>{title}</AppText>
        {description ? <AppText style={styles.description}>{description}</AppText> : null}
        {warning ? (
          <View style={styles.warningTag}>
            <AppText style={styles.warningText}>{warning}</AppText>
          </View>
        ) : null}
      </View>

      {right ??
        (showChevron ? (
          <NavArrowRight width={18} height={18} color="rgba(255,255,255,0.35)" strokeWidth={2} />
        ) : null)}
    </Pressable>
  );
}

export function SettingsSectionLabel({ children }: { children: string }) {
  return <AppText style={styles.sectionLabel}>{children}</AppText>;
}

export function SettingsDivider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 16,
  },
  icon: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  dangerTitle: {
    color: palette.red,
  },
  description: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  warningTag: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 100,
    backgroundColor: palette.redMuted,
  },
  warningText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.red,
  },
  sectionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: palette.textSecondary,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    marginHorizontal: 16,
    marginVertical: 6,
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
});

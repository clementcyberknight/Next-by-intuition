import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/design/components/AppText';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Radius } from '@/design/foundations/radius';

type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type AppButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: AppButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  accessibilityLabel?: string;
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
  compact = false,
  accessibilityLabel,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary'
      ? palette.primary
      : variant === 'danger'
        ? palette.redMuted
        : variant === 'ghost'
          ? 'transparent'
          : palette.surfaceRaised;

  const textColor =
    variant === 'primary'
      ? palette.white
      : variant === 'danger'
        ? palette.red
        : palette.offWhite;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.base,
        compact && styles.compact,
        { backgroundColor: background, opacity: isDisabled ? 0.45 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon}
          <AppText
            style={[
              styles.label,
              { color: textColor },
              compact && styles.compactLabel,
            ]}
          >
            {label}
          </AppText>
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: Radius.pill,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compact: {
    height: 40,
    paddingHorizontal: 16,
  },
  label: {
    fontFamily: 'Onest-SemiBold',
    fontSize: 16,
    lineHeight: 20,
  },
  compactLabel: {
    fontSize: 13,
  },
});

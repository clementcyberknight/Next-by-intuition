import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Radius } from '@/design/foundations/radius';

type IconButtonProps = {
  children: ReactNode;
  onPress?: () => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  active?: boolean;
};

export function IconButton({
  children,
  onPress,
  size = 42,
  style,
  accessibilityLabel,
  active = false,
}: IconButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      scaleTo={0.9}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: Radius.pill,
          backgroundColor: active ? palette.primary : 'rgba(255,255,255,0.07)',
          borderColor: active ? palette.primary : palette.border,
        },
        style,
      ]}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});

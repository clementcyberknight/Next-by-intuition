import { Text, type TextProps } from 'react-native';

import { palette, type ThemeColor } from '@/design/foundations/colors';
import { TextPresets, type TextVariant } from '@/design/foundations/typography';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: ThemeColor | string;
  align?: 'left' | 'center' | 'right';
};

/** The single themed text primitive. Choose a preset; never set fontWeight. */
export function AppText({
  variant = 'body',
  color = 'text',
  align,
  style,
  ...rest
}: AppTextProps) {
  const resolvedColor =
    color in palette ? palette[color as keyof typeof palette] : color;

  return (
    <Text
      style={[
        { color: resolvedColor, textAlign: align },
        TextPresets[variant],
        style,
      ]}
      {...rest}
    />
  );
}

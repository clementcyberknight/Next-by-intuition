import { StyleSheet } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type WordmarkProps = {
  size?: 'small' | 'large';
  muted?: boolean;
};

export function Wordmark({ size = 'small', muted = false }: WordmarkProps) {
  return (
    <AppText
      style={[
        styles.word,
        size === 'large' && styles.large,
        { color: muted ? palette.textSecondary : palette.white },
      ]}
    >
      next
    </AppText>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: Fonts.semibold,
    fontSize: 19,
    lineHeight: 22,
    letterSpacing: -0.7,
  },
  large: {
    fontSize: 34,
    lineHeight: 37,
    letterSpacing: -1.5,
  },
});

import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView, type SafeAreaViewProps } from 'react-native-safe-area-context';

import { palette } from '@/design/foundations/colors';

export type AppScreenProps = SafeAreaViewProps & {
  children?: ReactNode;
  edges?: SafeAreaViewProps['edges'];
};

/**
 * Root screen surface. On web the app is framed at phone width so the prototype
 * reads like the mobile product instead of stretching across a desktop.
 */
export function AppScreen({ edges = ['top'], style, children, ...rest }: AppScreenProps) {
  return (
    <View style={styles.outer}>
      <SafeAreaView
        edges={edges}
        style={[styles.inner, style]}
        {...rest}
      >
        {children}
      </SafeAreaView>
    </View>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  return <View style={styles.outer}>{children}</View>;
}

export const appFrameStyle = StyleSheet.create({
  content: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    alignSelf: 'center',
    backgroundColor: palette.black,
  },
});

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#030303' : palette.black,
    alignItems: 'center',
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    alignSelf: 'center',
    backgroundColor: palette.black,
  },
});

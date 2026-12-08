import { useFonts } from 'expo-font';
import { Image } from 'expo-image';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { palette } from '@/design/foundations/colors';
import { ToastProvider } from '@/shared/providers/ToastProvider';
import { WalletProvider, useWallet } from '@/shared/providers/WalletProvider';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const SPLASH_HANDS = require('@/assets/splash-hands-wide.png');

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.black,
    card: palette.surface,
    border: palette.border,
  },
};

function RootNavigator() {
  const { ready } = useWallet();
  const [fontsLoaded, fontsError] = useFonts({
    'Onest-Regular': require('@/assets/fonts/onest/static/Onest-Regular.ttf'),
    'Onest-Medium': require('@/assets/fonts/onest/static/Onest-Medium.ttf'),
    'Onest-SemiBold': require('@/assets/fonts/onest/static/Onest-SemiBold.ttf'),
    'Onest-Bold': require('@/assets/fonts/onest/static/Onest-Bold.ttf'),
    'Rubik-Regular': require('@/assets/fonts/Rubik/static/Rubik-Regular.ttf'),
    'Rubik-Medium': require('@/assets/fonts/Rubik/static/Rubik-Medium.ttf'),
    'Rubik-SemiBold': require('@/assets/fonts/Rubik/static/Rubik-SemiBold.ttf'),
    'Rubik-Bold': require('@/assets/fonts/Rubik/static/Rubik-Bold.ttf'),
  });

  const [minimumTimePassed, setMinimumTimePassed] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setMinimumTimePassed(true), 450);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontsError) && ready && minimumTimePassed) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsError, fontsLoaded, minimumTimePassed, ready]);

  if ((!fontsLoaded && !fontsError) || !ready || !minimumTimePassed) {
    return (
      <View style={styles.boot}>
        <Image source={SPLASH_HANDS} style={styles.bootHands} contentFit="contain" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.black },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <ThemeProvider value={appTheme}>
          <WalletProvider>
            <ToastProvider>
              <StatusBar style="light" />
              <NavigationBar style="light" />
              <RootNavigator />
            </ToastProvider>
          </WalletProvider>
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.black,
  },
  boot: {
    flex: 1,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootHands: {
    width: '100%',
    aspectRatio: 1535 / 499,
  },
});

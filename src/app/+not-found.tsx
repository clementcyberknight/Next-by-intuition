import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';

export default function NotFoundScreen() {
  return (
    <View style={styles.screen}>
      <AppText variant="displaySmall">Lost the signal.</AppText>
      <AppText variant="body" color="textSecondary" align="center">
        This market or page doesn&apos;t exist.
      </AppText>
      <Link href="/" style={styles.link}>
        Back to reels
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  link: {
    color: palette.primary,
    fontFamily: 'Onest-SemiBold',
    fontSize: 15,
    marginTop: 8,
  },
});

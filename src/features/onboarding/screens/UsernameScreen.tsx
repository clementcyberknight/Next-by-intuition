import { useRouter } from 'expo-router';
import { CheckCircle, WarningTriangle } from 'iconoir-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import {
  checkUsernameAvailability,
  completeUsernameOnboarding,
  fetchMyProfile,
} from '@/services/api/profileApi';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { useWallet } from '@/shared/providers/WalletProvider';
import { successFeedback } from '@/shared/utils/feedback';

const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';

const HINTS: Record<Exclude<Availability, 'checking' | 'available'>, string> = {
  idle: '3–24 characters. Letters, numbers and underscores only.',
  taken: 'That username is already taken. Try another.',
  invalid: 'Use 3–24 lowercase letters, numbers or underscores.',
  error: 'Could not reach the server. Keep typing to retry.',
};

export function UsernameScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address } = useWallet();

  const [username, setUsername] = useState('');
  const [remote, setRemote] = useState<{
    username: string;
    result: 'available' | 'taken' | 'invalid' | 'error';
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = username.trim().toLowerCase();
  const formatValid = USERNAME_PATTERN.test(value);
  const availability: Availability =
    value.length === 0
      ? 'idle'
      : !formatValid
        ? 'invalid'
        : remote?.username === value
          ? remote.result
          : 'checking';

  // Reinstalls keep the wallet but lose MMKV: trust the backend once it says
  // onboarding is already complete instead of asking again.
  useEffect(() => {
    if (!address) return;
    let active = true;
    fetchMyProfile(address)
      .then((profile) => {
        if (!active) return;
        if (profile.onboardingCompleted) {
          kv.set(StorageKeys.usernameChosen, true);
          router.replace('/(app)/(tabs)');
        }
      })
      .catch((err: unknown) => {
        console.warn('[username] Could not check existing profile:', err);
      });
    return () => {
      active = false;
    };
  }, [address, router]);

  useEffect(() => {
    if (value.length === 0 || !formatValid) return;
    let active = true;

    const timer = setTimeout(() => {
      checkUsernameAvailability(value)
        .then((result) => {
          if (!active) return;
          setRemote({
            username: value,
            result: !result.valid ? 'invalid' : result.available ? 'available' : 'taken',
          });
        })
        .catch(() => {
          if (!active) return;
          setRemote({ username: value, result: 'error' });
        });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formatValid, value]);

  const handleClaim = async () => {
    if (submitting || availability !== 'available' || !address) return;
    setSubmitting(true);
    setError(null);
    try {
      await completeUsernameOnboarding(address, username);
      kv.set(StorageKeys.usernameChosen, true);
      successFeedback();
      router.replace('/(app)/(tabs)');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not claim that username.';
      if (message.toLowerCase().includes('taken')) {
        setRemote({ username: value, result: 'taken' });
      } else {
        setError(message);
      }
      console.error('[username] Claim failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLater = () => {
    kv.set(StorageKeys.usernameChosen, true);
    router.replace('/(app)/(tabs)');
  };

  return (
    <AppScreen edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 28) }]}>
          <View style={styles.intro}>
            <AppText style={styles.eyebrow}>ONE LAST THING</AppText>
            <AppText variant="displayMedium">Pick your username</AppText>
            <AppText variant="body" color="textSecondary">
              It is how traders find you on Next. You can change it later in Manage.
            </AppText>
          </View>

          <View style={styles.field}>
            <View
              style={[
                styles.inputWrap,
                availability === 'available' && styles.inputWrapValid,
                availability === 'taken' && styles.inputWrapInvalid,
              ]}
            >
              <AppText style={styles.prefix}>@</AppText>
              <TextInput
                value={username}
                onChangeText={(text) => {
                  setUsername(text.toLowerCase().replace(/\s/g, ''));
                  setError(null);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                maxLength={24}
                placeholder="username"
                placeholderTextColor="rgba(255,255,255,0.32)"
                style={styles.input}
                selectionColor={palette.primary}
                returnKeyType="done"
                onSubmitEditing={() => void handleClaim()}
              />
              {availability === 'checking' ? (
                <ActivityIndicator size="small" color={palette.textSecondary} />
              ) : null}
              {availability === 'available' ? (
                <CheckCircle width={20} height={20} color={palette.green} strokeWidth={2} />
              ) : null}
              {availability === 'taken' || availability === 'invalid' ? (
                <WarningTriangle width={20} height={20} color={palette.red} strokeWidth={2} />
              ) : null}
            </View>

            <AppText
              variant="caption"
              color={availability === 'available' ? 'textSecondary' : 'textTertiary'}
            >
              {availability === 'available'
                ? `@${username.trim()} is available.`
                : HINTS[availability === 'checking' ? 'idle' : availability]}
            </AppText>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <AppText variant="caption" color="danger">
                {error}
              </AppText>
            </View>
          ) : null}

          <View style={styles.actions}>
            <AppButton
              label={submitting ? 'Saving…' : 'Claim username'}
              onPress={() => void handleClaim()}
              disabled={submitting || availability !== 'available'}
              loading={submitting}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose a username later"
              onPress={handleLater}
              style={({ pressed }) => [styles.laterButton, pressed && styles.pressed]}
            >
              <AppText variant="caption" color="textTertiary">
                Do this later
              </AppText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 60,
    gap: 24,
  },
  intro: {
    gap: 10,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: palette.textTertiary,
  },
  field: {
    gap: 10,
  },
  inputWrap: {
    height: 60,
    borderRadius: 18,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 4,
  },
  inputWrapValid: {
    borderColor: 'rgba(39, 200, 64, 0.55)',
  },
  inputWrapInvalid: {
    borderColor: 'rgba(255, 97, 114, 0.55)',
  },
  prefix: {
    fontFamily: Fonts.regular,
    fontSize: 19,
    lineHeight: 24,
    color: 'rgba(255,255,255,0.44)',
  },
  input: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 19,
    paddingVertical: 0,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  actions: {
    gap: 4,
  },
  laterButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});

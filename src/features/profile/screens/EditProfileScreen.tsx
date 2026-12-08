import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Camera, NavArrowLeft } from 'iconoir-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import {
  fetchMyProfile,
  updateMyProfile,
  uploadAvatar,
} from '@/services/api/profileApi';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { AvatarImages } from '@/shared/data/images';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;

function mimeTypeFor(uri: string, fallback?: string): string {
  if (fallback === 'image/png' || fallback === 'image/webp' || fallback === 'image/jpeg') {
    return fallback;
  }
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address } = useWallet();
  const { showToast } = useToast();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarMime, setAvatarMime] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    let active = true;
    fetchMyProfile(address)
      .then((profile) => {
        if (!active) return;
        setUsername(profile.username);
        setDisplayName(profile.displayName ?? '');
        setAvatarUrl(profile.avatarUrl);
      })
      .catch((err: unknown) => {
        console.error('[edit-profile] Failed to load profile:', err);
        if (active) setError('Could not load your profile. Pull back and retry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [address]);

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setAvatarUri(asset.uri);
      setAvatarMime(mimeTypeFor(asset.uri, asset.mimeType));
      setError(null);
    } catch (err: unknown) {
      console.error('[edit-profile] Image picker error:', err);
      showToast('Could not open your photo library.', 'error');
    }
  };

  const handleSave = async () => {
    if (saving) return;

    const trimmedUsername = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setError('Use 3–24 letters, numbers or underscores for your username.');
      return;
    }
    if (!address) {
      setError('Wallet is not ready yet.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      let nextAvatarUrl = avatarUrl;
      if (avatarUri) {
        nextAvatarUrl = await uploadAvatar({
          walletAddress: address,
          uri: avatarUri,
          contentType: avatarMime ?? 'image/jpeg',
        });
      }

      await updateMyProfile(address, {
        username: trimmedUsername,
        displayName: displayName.trim() || undefined,
        avatarUrl: nextAvatarUrl,
      });

      // Also satisfies the first-run username gate if the user skipped it.
      kv.set(StorageKeys.usernameChosen, true);
      showToast('Profile updated');
      router.back();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not save your profile.';
      console.error('[edit-profile] Save failed:', err);
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const avatarSource = avatarUri
    ? { uri: avatarUri }
    : avatarUrl
      ? { uri: avatarUrl }
      : AvatarImages.you;

  return (
    <AppScreen edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <NavArrowLeft width={22} height={22} color={palette.white} strokeWidth={2} />
        </Pressable>
        <AppText style={styles.headerTitle}>Edit profile</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save profile"
          disabled={saving}
          onPress={() => void handleSave()}
          style={({ pressed }) => [
            styles.saveButton,
            (pressed || saving) && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={palette.white} />
          ) : (
            <AppText style={styles.saveText}>Save</AppText>
          )}
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatarBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
              onPress={() => void handlePickAvatar()}
              style={({ pressed }) => [styles.avatarPressable, pressed && styles.pressed]}
            >
              <Image source={avatarSource} style={styles.avatar} contentFit="cover" />
              <View style={styles.avatarBadge}>
                <Camera width={16} height={16} color={palette.white} strokeWidth={2} />
              </View>
            </Pressable>
            <AppText variant="caption" color="textTertiary">
              Tap the photo to upload a new one
            </AppText>
          </View>

          <View style={styles.field}>
            <AppText style={styles.fieldLabel}>USERNAME</AppText>
            <View style={styles.inputWrap}>
              <AppText style={styles.inputPrefix}>@</AppText>
              <TextInput
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  setError(null);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
                placeholder="username"
                placeholderTextColor="rgba(255,255,255,0.32)"
                style={[styles.input, styles.inputWithPrefix]}
                selectionColor={palette.primary}
              />
            </View>
          </View>

          <View style={styles.field}>
            <AppText style={styles.fieldLabel}>DISPLAY NAME</AppText>
            <View style={styles.inputWrap}>
              <TextInput
                value={displayName}
                onChangeText={(text) => {
                  setDisplayName(text);
                  setError(null);
                }}
                maxLength={64}
                placeholder="Your name"
                placeholderTextColor="rgba(255,255,255,0.32)"
                style={styles.input}
                selectionColor={palette.primary}
              />
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <AppText variant="caption" color="danger">
                {error}
              </AppText>
            </View>
          ) : null}

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={palette.primary} size="small" />
            </View>
          ) : null}
        </ScrollView>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: palette.white,
  },
  saveButton: {
    minWidth: 66,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 16,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    color: palette.white,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 22,
  },
  avatarBlock: {
    alignItems: 'center',
    gap: 10,
  },
  avatarPressable: {
    width: 104,
    height: 104,
  },
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#242424',
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.primary,
    borderWidth: 3,
    borderColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.44)',
  },
  inputWrap: {
    height: 54,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  inputPrefix: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 21,
    color: 'rgba(255,255,255,0.44)',
  },
  input: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 16,
    paddingVertical: 0,
  },
  inputWithPrefix: {
    paddingLeft: 4,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  loadingRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.7,
  },
});

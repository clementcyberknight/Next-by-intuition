import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, NavArrowLeft } from 'iconoir-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import { submitSupportRequest } from '@/services/api/supportApi';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

const COPY = {
  support: {
    title: 'Contact support',
    subtitle: 'Tell us what went wrong and the team will get back to you.',
    placeholder: 'Describe the issue, what you expected, and anything you tried…',
    action: 'Send to support',
  },
  feature: {
    title: 'Request a feature',
    subtitle: 'Tell us what to build next. We read every request.',
    placeholder: 'Describe the feature and the problem it solves for you…',
    action: 'Send request',
  },
} as const;

export function SupportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { address } = useWallet();
  const { showToast } = useToast();
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = params.kind === 'feature' ? 'feature' : 'support';
  const copy = COPY[kind];

  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (submitting) return;
    if (message.trim().length < 10) {
      setError('Add a little more detail (at least 10 characters).');
      return;
    }
    if (!address) {
      setError('Wallet is not ready yet.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await submitSupportRequest({
        walletAddress: address,
        kind,
        message,
        email: email.trim() || undefined,
      });
      setSent(true);
    } catch (err: unknown) {
      const text = err instanceof Error ? err.message : 'Could not send your message.';
      console.error('[support] Submit failed:', err);
      setError(text);
      showToast(text, 'error');
    } finally {
      setSubmitting(false);
    }
  };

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
        <AppText style={styles.headerTitle}>{copy.title}</AppText>
        <View style={styles.backButton} />
      </View>

      {sent ? (
        <View style={styles.sentBlock}>
          <View style={styles.sentIcon}>
            <Check width={30} height={30} color={palette.white} strokeWidth={2.4} />
          </View>
          <AppText variant="displaySmall" align="center">
            Message sent.
          </AppText>
          <AppText variant="body" color="textSecondary" align="center">
            {kind === 'feature'
              ? 'Thanks — your feature request is in the queue.'
              : 'Thanks — support has your message and will follow up.'}
          </AppText>
          <AppButton label="Done" onPress={() => router.back()} style={styles.doneButton} />
        </View>
      ) : (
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
            <AppText variant="body" color="textSecondary">
              {copy.subtitle}
            </AppText>

            <View style={styles.field}>
              <AppText style={styles.fieldLabel}>EMAIL (OPTIONAL)</AppText>
              <View style={styles.inputWrap}>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  placeholder="you@example.com"
                  placeholderTextColor="rgba(255,255,255,0.32)"
                  style={styles.input}
                  selectionColor={palette.primary}
                />
              </View>
            </View>

            <View style={styles.field}>
              <AppText style={styles.fieldLabel}>MESSAGE</AppText>
              <TextInput
                value={message}
                onChangeText={(text) => {
                  setMessage(text);
                  setError(null);
                }}
                multiline
                maxLength={2000}
                textAlignVertical="top"
                placeholder={copy.placeholder}
                placeholderTextColor="rgba(255,255,255,0.32)"
                style={[styles.input, styles.messageInput]}
                selectionColor={palette.primary}
              />
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <AppText variant="caption" color="danger">
                  {error}
                </AppText>
              </View>
            ) : null}

            <AppButton
              label={submitting ? 'Sending…' : copy.action}
              onPress={() => void handleSubmit()}
              disabled={submitting}
              loading={submitting}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 20,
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
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  input: {
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 16,
    paddingVertical: 0,
  },
  messageInput: {
    minHeight: 160,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    fontSize: 15,
    lineHeight: 21,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  sentBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  sentIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  doneButton: {
    marginTop: 16,
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.7,
  },
});

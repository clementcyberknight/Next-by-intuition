import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
  type CameraType,
} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  ArrowLeft,
  Check,
  Flash,
  FlashOff,
  GraphUp,
  MediaImage,
  RefreshDouble,
  Search,
  Xmark,
} from 'iconoir-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/design/components/AppButton';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { Market } from '@/features/predict/domain/types';
import {
  searchJupiterMarkets,
  uploadAndPublishReel,
  type ReelTopic,
  type UploadStage,
} from '@/services/api/uploadApi';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

const MAX_DURATION_SEC = 60;

const TOPICS: { value: ReelTopic; label: string }[] = [
  { value: 'crypto', label: 'Crypto' },
  { value: 'politics', label: 'Politics' },
  { value: 'tech', label: 'Tech' },
  { value: 'celebrity', label: 'Culture' },
  { value: 'other', label: 'Other' },
];

const STAGE_LABELS: Record<UploadStage, string> = {
  authenticating: 'Signing in with Solana wallet…',
  presigning: 'Preparing secure R2 upload…',
  uploading: 'Uploading video to Cloudflare R2…',
  publishing: 'Queueing transcode & publishing reel…',
};

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function extractHashtags(caption: string): string[] {
  const tags = new Set<string>();
  const matches = caption.matchAll(/#([a-zA-Z0-9_]+)/g);
  for (const match of matches) {
    if (match[1]) tags.add(match[1].toLowerCase());
  }
  return [...tags].slice(0, 30);
}

const marketKeyExtractor = (item: Market) => item.id;

export function CreateReelScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address } = useWallet();

  const [cameraPerm, requestCameraPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();

  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [torch, setTorch] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordedDuration, setRecordedDuration] = useState<number | undefined>(undefined);
  const [caption, setCaption] = useState('');
  const parsedHashtags = useMemo(() => extractHashtags(caption), [caption]);
  const [topic, setTopic] = useState<ReelTopic>('crypto');
  const [linkedMarket, setLinkedMarket] = useState<Market | null>(null);

  const [marketPickerOpen, setMarketPickerOpen] = useState(false);
  const [marketQuery, setMarketQuery] = useState('');
  const [marketResults, setMarketResults] = useState<Market[]>([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<UploadStage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const previewPlayer = useVideoPlayer(recordedUri ?? '', (player) => {
    player.loop = true;
    if (recordedUri) {
      player.play();
    }
  });

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    if (!marketPickerOpen) return;
    let active = true;
    const timer = setTimeout(() => {
      setMarketLoading(true);
      setMarketError(null);
      searchJupiterMarkets(marketQuery)
        .then((items) => {
          if (!active) return;
          setMarketResults(items);
          setMarketLoading(false);
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Unable to load Jupiter markets.';
          console.error('[create-reel] Market search failed:', err);
          if (!active) return;
          setMarketError(msg);
          setMarketLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [marketPickerOpen, marketQuery]);

  const handleRequestPermissions = useCallback(async () => {
    try {
      let camera = cameraPerm;
      if (!camera?.granted) camera = await requestCameraPerm();
      if (!camera?.granted) {
        if (!camera?.canAskAgain) {
          showToast('Camera access is blocked — enable it in Settings.', 'error');
        }
        return;
      }

      let mic = micPerm;
      if (!mic?.granted) mic = await requestMicPerm();
      if (!mic?.granted && !mic?.canAskAgain) {
        showToast('Microphone access is blocked — enable it in Settings.', 'error');
      }
    } catch (err: unknown) {
      console.error('[create-reel] Permission request failed:', err);
      showToast('Could not request camera permissions.', 'error');
    }
  }, [cameraPerm, micPerm, requestCameraPerm, requestMicPerm, showToast]);

  // Ask once on arrival (TikTok-style) rather than waiting for an extra tap.
  const askedPermissions = useRef(false);
  useEffect(() => {
    if (askedPermissions.current) return;
    if (!cameraPerm || !micPerm) return;
    if (cameraPerm.granted && micPerm.granted) return;
    if (!cameraPerm.canAskAgain && !micPerm.canAskAgain) return;
    askedPermissions.current = true;
    void handleRequestPermissions();
  }, [cameraPerm, micPerm, handleRequestPermissions]);

  const handleFlipCamera = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  const handleToggleTorch = useCallback(() => {
    setTorch((prev) => !prev);
  }, []);

  const handlePickFromGallery = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        videoMaxDuration: MAX_DURATION_SEC,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setRecordedUri(asset.uri);
      setRecordedDuration(
        asset.duration ? Math.round(asset.duration / 1000) : undefined,
      );
      setUploadError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not open video library.';
      console.error('[create-reel] Gallery picker error:', err);
      showToast(msg);
    }
  }, [showToast]);

  const handleToggleRecord = useCallback(async () => {
    if (!cameraRef.current) return;

    if (recording) {
      cameraRef.current.stopRecording();
      return;
    }

    setElapsedSec(0);
    setRecording(true);
    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: MAX_DURATION_SEC,
      });
      if (video?.uri) {
        setRecordedUri(video.uri);
        setRecordedDuration(elapsedSec > 0 ? elapsedSec : undefined);
        setUploadError(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Recording failed.';
      console.error('[create-reel] Camera record error:', err);
      showToast(msg);
    } finally {
      setRecording(false);
    }
  }, [elapsedSec, recording, showToast]);

  const handleRetake = useCallback(() => {
    setRecordedUri(null);
    setRecordedDuration(undefined);
    setUploadError(null);
  }, []);

  const handlePublish = useCallback(async () => {
    if (uploading || !recordedUri) return;
    if (!address) {
      setUploadError('Solana wallet is not ready yet.');
      return;
    }
    if (caption.trim().length === 0) {
      setUploadError('Add a short caption before posting.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      await uploadAndPublishReel({
        walletAddress: address,
        videoUri: recordedUri,
        caption,
        topic,
        hashtags: extractHashtags(caption),
        durationSec: recordedDuration,
        linkedMarket,
        onStage: setUploadStage,
      });
      showToast('Reel uploaded! Processing in background.');
      router.back();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      console.error('[create-reel] Publish error:', err);
      setUploadError(msg);
    } finally {
      setUploading(false);
      setUploadStage(null);
    }
  }, [
    address,
    caption,
    linkedMarket,
    recordedDuration,
    recordedUri,
    router,
    showToast,
    topic,
    uploading,
  ]);

  const renderMarketOption = useCallback(
    ({ item }: { item: Market }) => {
      const selected = linkedMarket?.id === item.id;
      const lead = item.outcomes[0];
      return (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLinkedMarket(item);
            setMarketPickerOpen(false);
          }}
          style={[styles.marketRow, selected && styles.marketRowSelected]}
        >
          <View style={styles.marketRowCopy}>
            <AppText variant="label" numberOfLines={2}>
              {item.title}
            </AppText>
            <AppText variant="caption" color="textTertiary">
              {item.category} · {lead ? `${lead.label} ${lead.price}¢` : 'Open'} · Closes {item.closes}
            </AppText>
          </View>
          {selected ? (
            <Check width={18} height={18} color={palette.primary} strokeWidth={2.4} />
          ) : null}
        </Pressable>
      );
    },
    [linkedMarket?.id],
  );

  const marketPickerModal = useMemo(
    () => (
      <Modal
        visible={marketPickerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setMarketPickerOpen(false)}
      >
        <View style={[styles.modalHost, { paddingTop: Math.max(insets.top, 16) }]}>
          <View style={styles.modalHeader}>
            <AppText variant="subtitle">Link Prediction Market</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close market picker"
              onPress={() => setMarketPickerOpen(false)}
              style={styles.modalClose}
            >
              <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.modalSearchWrap}>
            <Search width={18} height={18} color={palette.textTertiary} strokeWidth={1.8} />
            <TextInput
              value={marketQuery}
              onChangeText={setMarketQuery}
              placeholder="Search live Jupiter markets…"
              placeholderTextColor={palette.textTertiary}
              style={styles.modalSearchInput}
              selectionColor={palette.primary}
              autoCorrect={false}
            />
          </View>

          {marketError ? (
            <View style={styles.errorBanner}>
              <AppText variant="caption" color="danger">
                {marketError}
              </AppText>
            </View>
          ) : null}

          {marketLoading ? (
            <View style={styles.modalCenter}>
              <ActivityIndicator color={palette.primary} />
            </View>
          ) : (
            <FlatList
              data={marketResults}
              keyExtractor={marketKeyExtractor}
              renderItem={renderMarketOption}
              contentContainerStyle={styles.modalList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.modalCenter}>
                  <AppText variant="body" color="textSecondary">
                    No open Jupiter markets found.
                  </AppText>
                </View>
              }
            />
          )}
        </View>
      </Modal>
    ),
    [
      insets.top,
      marketError,
      marketLoading,
      marketPickerOpen,
      marketQuery,
      marketResults,
      renderMarketOption,
    ],
  );

  // Stage 2: Review & Post Composer (Instagram / TikTok post layout)
  if (recordedUri) {
    return (
      <View style={[styles.composerScreen, { paddingTop: insets.top }]}>
        <View style={styles.composerHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to camera"
            onPress={handleRetake}
            style={styles.headerBtn}
          >
            <ArrowLeft width={22} height={22} color={palette.white} strokeWidth={2} />
          </Pressable>
          <AppText variant="subtitle">New Reel</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Post reel"
            disabled={uploading}
            onPress={() => void handlePublish()}
            style={[styles.postPill, uploading && styles.postPillDisabled]}
          >
            <AppText style={styles.postPillText}>
              {uploading ? 'Posting…' : 'Post'}
            </AppText>
          </Pressable>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={[
              styles.composerContent,
              { paddingBottom: Math.max(insets.bottom + 24, 36) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.previewRow}>
              <View style={styles.previewFrame}>
                <VideoView
                  player={previewPlayer}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  nativeControls={false}
                />
              </View>

              <TextInput
                value={caption}
                onChangeText={(text) => {
                  setCaption(text);
                  setUploadError(null);
                }}
                placeholder="Write a caption and add #hashtags…"
                placeholderTextColor={palette.textTertiary}
                multiline
                maxLength={2200}
                style={styles.captionInput}
                selectionColor={palette.primary}
                textAlignVertical="top"
              />
            </View>

            {parsedHashtags.length > 0 ? (
              <View style={styles.hashtagRow}>
                {parsedHashtags.map((tag) => (
                  <View key={tag} style={styles.hashtagChip}>
                    <AppText style={styles.hashtagText}>#{tag}</AppText>
                  </View>
                ))}
              </View>
            ) : (
              <AppText variant="caption" color="textTertiary">
                Add #hashtags in your caption so the feed can surface this reel.
              </AppText>
            )}

            <View style={styles.section}>
              <AppText variant="labelSmall" color="textTertiary">
                TOPIC
              </AppText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.topicRow}
              >
                {TOPICS.map((item) => {
                  const active = topic === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setTopic(item.value)}
                      style={[styles.topicChip, active && styles.topicChipActive]}
                    >
                      <AppText
                        style={[styles.topicChipText, active && styles.topicChipTextActive]}
                      >
                        {item.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.section}>
              <AppText variant="labelSmall" color="textTertiary">
                PREDICTION MARKET (OPTIONAL)
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Link a prediction market"
                onPress={() => setMarketPickerOpen(true)}
                style={styles.marketCard}
              >
                <View style={styles.marketCardIcon}>
                  <GraphUp width={20} height={20} color={palette.primary} strokeWidth={2} />
                </View>
                <View style={styles.marketCardCopy}>
                  <AppText variant="label" numberOfLines={2}>
                    {linkedMarket ? linkedMarket.title : 'Link a Jupiter Prediction Market'}
                  </AppText>
                  <AppText variant="caption" color="textTertiary">
                    {linkedMarket
                      ? `${linkedMarket.category} · Viewers can trade YES/NO directly from this reel`
                      : 'Attach a live YES/NO market so viewers can trade right from your video'}
                  </AppText>
                </View>
                {linkedMarket ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Unlink market"
                    onPress={() => setLinkedMarket(null)}
                    hitSlop={10}
                  >
                    <Xmark width={18} height={18} color={palette.textSecondary} strokeWidth={2} />
                  </Pressable>
                ) : null}
              </Pressable>
            </View>

            {uploadStage ? (
              <View style={styles.progressBanner}>
                <ActivityIndicator size="small" color={palette.primary} />
                <AppText variant="caption" color="textSecondary">
                  {STAGE_LABELS[uploadStage]}
                </AppText>
              </View>
            ) : null}

            {uploadError ? (
              <View style={styles.errorBanner}>
                <AppText variant="caption" color="danger">
                  {uploadError}
                </AppText>
              </View>
            ) : null}

            <AppButton
              label={uploading ? 'Publishing Reel…' : 'Publish Reel'}
              variant="primary"
              disabled={uploading}
              onPress={() => void handlePublish()}
            />
          </ScrollView>
        </KeyboardAvoidingView>

        {marketPickerModal}
      </View>
    );
  }

  // Permission gate
  if (!cameraPerm || !micPerm) {
    return (
      <View style={styles.permissionScreen}>
        <ActivityIndicator color={palette.primary} />
      </View>
    );
  }

  if (!cameraPerm.granted || !micPerm.granted) {
    const cameraBlocked = !cameraPerm.granted && !cameraPerm.canAskAgain;
    const micBlocked = !micPerm.granted && !micPerm.canAskAgain;
    const blocked = cameraBlocked || micBlocked;

    return (
      <View style={[styles.permissionScreen, { paddingTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={[styles.closeFloating, { top: insets.top + 12 }]}
        >
          <Xmark width={24} height={24} color={palette.white} strokeWidth={2} />
        </Pressable>
        <AppText variant="displaySmall" align="center">
          Record your take.
        </AppText>
        <AppText variant="body" color="textSecondary" align="center">
          {blocked
            ? 'Camera or microphone access is switched off in your phone settings. Turn it on to film, or post a video from your library.'
            : 'Next needs your camera and microphone to film reels and add a description, hashtags and a prediction market. You can also post a video from your library.'}
        </AppText>
        {blocked ? (
          <AppButton
            label="Open Settings"
            variant="primary"
            onPress={() => void Linking.openSettings()}
            style={styles.permBtn}
          />
        ) : (
          <AppButton
            label="Enable Camera & Mic"
            variant="primary"
            onPress={() => void handleRequestPermissions()}
            style={styles.permBtn}
          />
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => void handlePickFromGallery()}
          style={styles.galleryTextBtn}
        >
          <AppText variant="label" color="textSecondary">
            Or choose a video from library
          </AppText>
        </Pressable>
      </View>
    );
  }

  // Stage 1: Full-screen TikTok / Instagram Camera Capture
  return (
    <View style={styles.cameraScreen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        mode="video"
        enableTorch={torch}
      />

      {/* Top bar */}
      <View style={[styles.camTopBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close camera"
          onPress={() => router.back()}
          style={styles.camCircleBtn}
        >
          <Xmark width={22} height={22} color={palette.white} strokeWidth={2.1} />
        </Pressable>

        {recording ? (
          <View style={styles.timerPill}>
            <View style={styles.recDot} />
            <AppText style={styles.timerText}>
              {formatTimer(elapsedSec)} / {formatTimer(MAX_DURATION_SEC)}
            </AppText>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Link a market"
            onPress={() => setMarketPickerOpen(true)}
            style={styles.linkTopPill}
          >
            <GraphUp width={15} height={15} color={palette.white} strokeWidth={2} />
            <AppText style={styles.linkTopText} numberOfLines={1}>
              {linkedMarket ? linkedMarket.title : 'Link Market'}
            </AppText>
          </Pressable>
        )}

        <View style={styles.camSpacer} />
      </View>

      {/* Right vertical tool rail (TikTok / Instagram pattern) */}
      <View style={[styles.camRightRail, { top: insets.top + 74 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Flip camera"
          onPress={handleFlipCamera}
          style={styles.railTool}
        >
          <View style={styles.camCircleBtn}>
            <RefreshDouble width={20} height={20} color={palette.white} strokeWidth={1.9} />
          </View>
          <AppText style={styles.railLabel}>Flip</AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={torch ? 'Turn flash off' : 'Turn flash on'}
          onPress={handleToggleTorch}
          style={styles.railTool}
        >
          <View style={styles.camCircleBtn}>
            {torch ? (
              <Flash width={20} height={20} color={palette.orange} strokeWidth={2} />
            ) : (
              <FlashOff width={20} height={20} color={palette.white} strokeWidth={1.9} />
            )}
          </View>
          <AppText style={styles.railLabel}>Flash</AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Link prediction market"
          onPress={() => setMarketPickerOpen(true)}
          style={styles.railTool}
        >
          <View
            style={[
              styles.camCircleBtn,
              linkedMarket && { backgroundColor: palette.primary },
            ]}
          >
            <GraphUp width={20} height={20} color={palette.white} strokeWidth={1.9} />
          </View>
          <AppText style={styles.railLabel}>Market</AppText>
        </Pressable>
      </View>

      {/* Bottom shutter & gallery controls */}
      <View style={[styles.camBottomBar, { paddingBottom: Math.max(insets.bottom + 18, 28) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pick video from gallery"
          onPress={() => void handlePickFromGallery()}
          style={styles.bottomSideBtn}
          disabled={recording}
        >
          <View style={styles.galleryTile}>
            <MediaImage width={22} height={22} color={palette.white} strokeWidth={1.8} />
          </View>
          <AppText style={styles.railLabel}>Upload</AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Stop recording' : 'Start recording'}
          onPress={() => void handleToggleRecord()}
          style={styles.shutterOuter}
        >
          <View style={[styles.shutterInner, recording && styles.shutterRecording]} />
        </Pressable>

        <View style={styles.bottomSideBtn}>
          <View style={styles.durationBadge}>
            <AppText style={styles.durationText}>{MAX_DURATION_SEC}s</AppText>
          </View>
          <AppText style={styles.railLabel}>Max</AppText>
        </View>
      </View>

      {marketPickerModal}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cameraScreen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: palette.black,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  closeFloating: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBtn: {
    width: '100%',
    marginTop: 8,
  },
  galleryTextBtn: {
    paddingVertical: 10,
  },
  camTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  camCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  camSpacer: {
    width: 42,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.red,
  },
  timerText: {
    fontFamily: Fonts.displayMedium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.white,
  },
  linkTopPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 210,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  linkTopText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.white,
  },
  camRightRail: {
    position: 'absolute',
    right: 14,
    gap: 18,
    alignItems: 'center',
    zIndex: 10,
  },
  railTool: {
    alignItems: 'center',
    gap: 4,
  },
  railLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.white,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  camBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    zIndex: 10,
  },
  bottomSideBtn: {
    alignItems: 'center',
    gap: 6,
    width: 64,
  },
  galleryTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 5,
    borderColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.red,
  },
  shutterRecording: {
    width: 30,
    height: 30,
    borderRadius: 8,
  },
  durationBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationText: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    color: palette.white,
  },
  composerScreen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  composerHeader: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  headerBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: palette.primary,
  },
  postPillDisabled: {
    opacity: 0.5,
  },
  postPillText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 17,
    color: palette.white,
  },
  composerContent: {
    padding: 16,
    gap: 20,
  },
  previewRow: {
    flexDirection: 'row',
    gap: 14,
  },
  previewFrame: {
    width: 108,
    height: 168,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  captionInput: {
    flex: 1,
    minHeight: 168,
    borderRadius: 14,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    padding: 12,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 21,
  },
  section: {
    gap: 10,
  },
  hashtagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hashtagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: palette.primaryMuted,
    borderWidth: 1,
    borderColor: palette.primarySoft,
  },
  hashtagText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 15,
    color: palette.primaryLight,
  },
  topicRow: {
    gap: 8,
  },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  topicChipActive: {
    backgroundColor: palette.primaryMuted,
    borderColor: palette.primary,
  },
  topicChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  topicChipTextActive: {
    color: palette.white,
  },
  marketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.borderStrong,
  },
  marketCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketCardCopy: {
    flex: 1,
    gap: 3,
  },
  progressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.surface,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  modalHost: {
    flex: 1,
    backgroundColor: palette.black,
    paddingHorizontal: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSearchWrap: {
    height: 46,
    borderRadius: 14,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 14,
  },
  modalSearchInput: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  modalList: {
    paddingBottom: 32,
    gap: 10,
  },
  modalCenter: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  marketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  marketRowSelected: {
    borderColor: palette.primary,
    backgroundColor: palette.primaryMuted,
  },
  marketRowCopy: {
    flex: 1,
    gap: 4,
  },
});

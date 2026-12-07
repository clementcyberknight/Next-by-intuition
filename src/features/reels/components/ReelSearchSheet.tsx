import { Image } from 'expo-image';
import { Search, Xmark } from 'iconoir-react-native';
import { useMemo, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import { useSheetDismiss } from '@/features/reels/hooks/useSheetDismiss';

type ReelSearchSheetProps = {
  feed: Reel[];
  onClose: () => void;
  onSelect: (reel: Reel) => void;
};

/**
 * Search across everything the feed knows about: creators, captions, tags,
 * audio and the linked market. Results jump the feed to the matching reel.
 */
export function ReelSearchSheet({ feed, onClose, onSelect }: ReelSearchSheetProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const { translateY, panHandlers } = useSheetDismiss(onClose);

  const term = query.trim().toLowerCase().replace(/^[@#]/, '');

  const creators = useMemo(() => {
    if (!term) return [];
    const seen = new Set<string>();
    return feed.filter((reel) => {
      const hit =
        reel.author.name.toLowerCase().includes(term) ||
        reel.author.handle.toLowerCase().includes(term);
      if (!hit || seen.has(reel.author.handle)) return false;
      seen.add(reel.author.handle);
      return true;
    });
  }, [feed, term]);

  const reels = useMemo(() => {
    if (!term) return [];
    return feed.filter(
      (reel) =>
        reel.caption.toLowerCase().includes(term) ||
        reel.audio.toLowerCase().includes(term) ||
        reel.trade.label.toLowerCase().includes(term) ||
        reel.tags.some((tag) => tag.toLowerCase().includes(term))
    );
  }, [feed, term]);

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const reel of feed) {
      for (const tag of reel.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [feed]);

  const hasResults = creators.length > 0 || reels.length > 0;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.host}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close search" />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboard}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                paddingBottom: Math.max(insets.bottom, 10),
                transform: [{ translateY }],
              },
            ]}
          >
            <View style={styles.dragZone} {...panHandlers}>
              <View style={styles.handle} />
            </View>

            <View style={styles.header}>
              <View style={styles.headerCopy}>
                <AppText variant="heading">Search</AppText>
                <AppText variant="caption" color="textTertiary">
                  Creators, captions, tags and markets
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close search"
                onPress={onClose}
                style={styles.closeButton}
              >
                <Xmark width={16} height={16} color={palette.textSecondary} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={[styles.inputWrap, focused && styles.inputWrapFocused]}>
              <Search width={17} height={17} color={palette.textTertiary} strokeWidth={1.9} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search Next"
                placeholderTextColor={palette.textTertiary}
                style={styles.input}
                selectionColor={palette.primary}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
              {query ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setQuery('')}
                  hitSlop={8}
                >
                  <Xmark width={14} height={14} color={palette.textSecondary} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.resultsContent}
            >
              {!term ? (
                <View style={styles.section}>
                  <AppText style={styles.sectionLabel}>Trending tags</AppText>
                  <View style={styles.tagWrap}>
                    {trendingTags.map((tag) => (
                      <Pressable
                        key={tag}
                        accessibilityRole="button"
                        accessibilityLabel={`Search ${tag}`}
                        onPress={() => setQuery(tag)}
                        style={({ pressed }) => [styles.tagChip, pressed && styles.pressed]}
                      >
                        <AppText style={styles.tagChipText}>#{tag}</AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              {term && !hasResults ? (
                <View style={styles.empty}>
                  <AppText variant="subtitle">No matches</AppText>
                  <AppText variant="body" color="textTertiary" align="center">
                    Nothing for “{query.trim()}”. Try a creator, a ticker, or a tag.
                  </AppText>
                </View>
              ) : null}

              {creators.length > 0 ? (
                <View style={styles.section}>
                  <AppText style={styles.sectionLabel}>Creators</AppText>
                  {creators.map((reel) => (
                    <Pressable
                      key={reel.author.handle}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${reel.author.name}'s reel`}
                      onPress={() => onSelect(reel)}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                    >
                      <Avatar source={reel.author.avatar} size={40} />
                      <View style={styles.rowCopy}>
                        <View style={styles.nameRow}>
                          <AppText style={styles.rowTitle}>{reel.author.name}</AppText>
                          {reel.author.verified ? <View style={styles.verifiedDot} /> : null}
                        </View>
                        <AppText variant="caption" color="textTertiary" numberOfLines={1}>
                          @{reel.author.handle} · {reel.author.followers} followers
                        </AppText>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {reels.length > 0 ? (
                <View style={styles.section}>
                  <AppText style={styles.sectionLabel}>Reels</AppText>
                  {reels.map((reel) => (
                    <Pressable
                      key={reel.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open reel from ${reel.author.name}`}
                      onPress={() => onSelect(reel)}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                    >
                      <Image source={reel.image} style={styles.thumb} contentFit="cover" />
                      <View style={styles.rowCopy}>
                        <AppText style={styles.rowTitle} numberOfLines={1}>
                          {reel.caption}
                        </AppText>
                        <AppText variant="caption" color="textTertiary" numberOfLines={1}>
                          {reel.author.name} · {reel.trade.label}
                        </AppText>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.66)',
  },
  keyboard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    height: '86%',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#0E0E10',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingTop: 9,
  },
  dragZone: {
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  headerCopy: {
    gap: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 44,
    marginHorizontal: 16,
    paddingHorizontal: 13,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  inputWrapFocused: {
    borderColor: 'rgba(0,82,255,0.7)',
  },
  input: {
    flex: 1,
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 19,
    padding: 0,
    outlineWidth: 0,
    // React Native's TextStyle types omit `none`; this is the only value that
    // removes Chrome's native focus ring on web.
    outlineStyle: 'none' as 'solid',
  },
  resultsContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 22,
  },
  section: {
    gap: 4,
  },
  sectionLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: palette.textTertiary,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    color: palette.white,
  },
  verifiedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.blue,
    borderWidth: 2,
    borderColor: palette.white,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: palette.surface,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  tagChipText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  empty: {
    paddingTop: 34,
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.7,
  },
});

import { FlashList } from '@shopify/flash-list';
import {
  Heart,
  HeartSolid,
  NavArrowDown,
  NavArrowUp,
  Send,
  Xmark,
} from 'iconoir-react-native';
import { useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { getCommentThreads } from '@/features/reels/data/comments';
import { useSheetDismiss } from '@/features/reels/hooks/useSheetDismiss';
import type {
  CommentReply,
  CommentUser,
  ReelComment,
} from '@/features/reels/domain/commentTypes';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import { useToast } from '@/shared/providers/ToastProvider';
import { AvatarImages } from '@/shared/data/images';

type ReelCommentsSheetProps = {
  reel: Reel;
  onClose: () => void;
};

const YOU: CommentUser = {
  name: 'nova',
  handle: 'nova.sol',
  avatar: AvatarImages.you,
};

export function ReelCommentsSheet({ reel, onClose }: ReelCommentsSheetProps) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [threads, setThreads] = useState<ReelComment[]>(() => getCommentThreads(reel.id));
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [replyTo, setReplyTo] = useState<{ commentId: string; handle: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [sort, setSort] = useState<'Top' | 'Newest'>('Top');
  const [inputFocused, setInputFocused] = useState(false);
  const hasNewline = draft.includes('\n');
  const { translateY, panHandlers } = useSheetDismiss(onClose);

  const totalComments =
    reel.comments + threads.reduce((count, thread) => count + (thread.replies?.length ?? 0), 0);
  const visibleThreads =
    sort === 'Top' ? threads : [...threads].reverse();

  const toggleLike = (commentId: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === commentId
          ? {
              ...thread,
              liked: !thread.liked,
              likes: thread.likes + (thread.liked ? -1 : 1),
            }
          : thread
      )
    );
  };

  const toggleReplyLike = (commentId: string, replyId: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === commentId
          ? {
              ...thread,
              replies: thread.replies?.map((reply) =>
                reply.id === replyId
                  ? {
                      ...reply,
                      liked: !reply.liked,
                      likes: reply.likes + (reply.liked ? -1 : 1),
                    }
                  : reply
              ),
            }
          : thread
      )
    );
  };

  const toggleExpanded = (commentId: string) => {
    setExpanded((current) => ({ ...current, [commentId]: !current[commentId] }));
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) return;

    if (replyTo) {
      const targetId = replyTo.commentId;
      const reply: CommentReply = {
        id: `reply-${Date.now()}`,
        user: YOU,
        text,
        time: 'now',
        likes: 0,
      };
      setThreads((current) =>
        current.map((thread) =>
          thread.id === targetId
            ? { ...thread, replies: [...(thread.replies ?? []), reply] }
            : thread
        )
      );
      setExpanded((current) => ({ ...current, [targetId]: true }));
      setReplyTo(null);
      showToast(`Replied to @${replyTo.handle}`);
    } else {
      const comment: ReelComment = {
        id: `comment-${Date.now()}`,
        user: YOU,
        text,
        time: 'now',
        likes: 0,
      };
      setThreads((current) => [comment, ...current]);
      showToast('Comment posted');
    }

    setDraft('');
  };

  const renderReplies = (thread: ReelComment) => {
    if (!thread.replies?.length) return null;

    if (!expanded[thread.id]) {
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${thread.replies.length} replies`}
          onPress={() => toggleExpanded(thread.id)}
          style={styles.viewReplies}
        >
          <NavArrowDown width={13} height={13} color={palette.primaryLight} strokeWidth={2} />
          <AppText style={styles.viewRepliesText}>
            View {thread.replies.length} {thread.replies.length === 1 ? 'reply' : 'replies'}
          </AppText>
        </Pressable>
      );
    }

    return (
      <View style={styles.repliesWrap}>
        <View style={styles.replyLine} />
        <View style={styles.replies}>
          {thread.replies.map((reply) => (
            <View key={reply.id} style={styles.replyRow}>
              <Avatar source={reply.user.avatar} size={26} />
              <View style={styles.replyBody}>
                <View style={styles.userRow}>
                  <AppText style={styles.replyName}>{reply.user.name}</AppText>
                  {reply.user.isCreator ? (
                    <View style={styles.creatorBadge}>
                      <AppText style={styles.creatorBadgeText}>CREATOR</AppText>
                    </View>
                  ) : null}
                </View>
                <AppText style={styles.replyText}>
                  <AppText style={styles.replyHandle}>@{reply.user.handle} </AppText>
                  {reply.text}
                </AppText>
                <View style={styles.replyFooter}>
                  <AppText variant="micro" color="textTertiary">
                    {reply.time}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Reply to ${reply.user.handle}`}
                    onPress={() =>
                      setReplyTo({ commentId: thread.id, handle: reply.user.handle })
                    }
                  >
                    <AppText style={styles.replyAction}>Reply</AppText>
                  </Pressable>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={reply.liked ? 'Unlike reply' : 'Like reply'}
                onPress={() => toggleReplyLike(thread.id, reply.id)}
                style={styles.likeButton}
              >
                {reply.liked ? (
                  <HeartSolid width={13} height={13} color={palette.primaryLight} />
                ) : (
                  <Heart width={13} height={13} color={palette.textTertiary} strokeWidth={1.8} />
                )}
                <AppText style={styles.likeCount}>{reply.likes}</AppText>
              </Pressable>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hide replies"
            onPress={() => toggleExpanded(thread.id)}
            style={styles.viewReplies}
          >
            <NavArrowUp width={13} height={13} color={palette.primaryLight} strokeWidth={2} />
            <AppText style={styles.viewRepliesText}>Hide replies</AppText>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.host}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close comments" />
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
            <View
              testID="comments-drag-zone"
              style={styles.dragZone}
              {...panHandlers}
            >
              <View style={styles.handle} />
            </View>

            <View style={styles.header}>
              <View style={styles.headerCopy}>
                <AppText variant="heading">Comments</AppText>
                <AppText variant="caption" color="textTertiary">
                  {totalComments.toLocaleString()} comments · @{reel.author.handle}
                </AppText>
              </View>
              <View style={styles.headerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change comment sort"
                  onPress={() => setSort((current) => (current === 'Top' ? 'Newest' : 'Top'))}
                  style={styles.sortPill}
                >
                  <AppText style={styles.sortText}>{sort}</AppText>
                </Pressable>
              </View>
            </View>

            <View style={styles.listWrap}>
              <FlashList
                data={visibleThreads}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <View style={styles.comment}>
                    <Avatar source={item.user.avatar} size={34} />
                    <View style={styles.commentBody}>
                      <View style={styles.userRow}>
                        <AppText style={styles.commentName}>{item.user.name}</AppText>
                        {item.user.isCreator ? (
                          <View style={styles.creatorBadge}>
                            <AppText style={styles.creatorBadgeText}>CREATOR</AppText>
                          </View>
                        ) : null}
                      </View>
                      {item.pinned ? (
                        <View style={styles.pinnedRow}>
                          <AppText style={styles.pinnedText}>Pinned by creator</AppText>
                        </View>
                      ) : null}
                      <AppText style={styles.commentText}>{item.text}</AppText>
                      <View style={styles.commentFooter}>
                        <AppText variant="micro" color="textTertiary">
                          {item.time}
                        </AppText>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Reply to ${item.user.handle}`}
                          onPress={() =>
                            setReplyTo({ commentId: item.id, handle: item.user.handle })
                          }
                        >
                          <AppText style={styles.replyAction}>Reply</AppText>
                        </Pressable>
                        {item.creatorLiked ? (
                          <View style={styles.creatorLiked}>
                            <HeartSolid width={10} height={10} color={palette.primaryLight} />
                            <AppText style={styles.creatorLikedText}>Creator</AppText>
                          </View>
                        ) : null}
                      </View>
                      {renderReplies(item)}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={item.liked ? 'Unlike comment' : 'Like comment'}
                      onPress={() => toggleLike(item.id)}
                      style={styles.likeButton}
                    >
                      {item.liked ? (
                        <HeartSolid width={16} height={16} color={palette.primaryLight} />
                      ) : (
                        <Heart
                          width={16}
                          height={16}
                          color={palette.textTertiary}
                          strokeWidth={1.8}
                        />
                      )}
                      <AppText style={styles.likeCount}>{item.likes}</AppText>
                    </Pressable>
                  </View>
                )}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <AppText variant="heading">Start the conversation.</AppText>
                    <AppText variant="body" color="textTertiary" align="center">
                      Be the first to comment on this reel.
                    </AppText>
                  </View>
                }
              />
            </View>

            {replyTo ? (
              <View style={styles.replyingBar}>
                <AppText variant="caption" color="textTertiary">
                  Replying to <AppText style={styles.replyingHandle}>@{replyTo.handle}</AppText>
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel reply"
                  onPress={() => setReplyTo(null)}
                >
                  <Xmark width={14} height={14} color={palette.textTertiary} strokeWidth={1.8} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.inputRow}>
              <Avatar source={YOU.avatar} size={30} />
              <View
                style={[
                  styles.inputWrap,
                  hasNewline && styles.inputWrapExpanded,
                  inputFocused && styles.inputWrapFocused,
                ]}
              >
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={replyTo ? `Reply to @${replyTo.handle}…` : 'Add a comment…'}
                  placeholderTextColor={palette.textTertiary}
                  style={[
                    styles.input,
                    hasNewline ? styles.inputMultiline : styles.inputSingleLine,
                  ]}
                  selectionColor={palette.primary}
                  returnKeyType="send"
                  multiline
                  maxLength={280}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                onPress={submit}
                disabled={!draft.trim()}
                style={[styles.sendButton, !draft.trim() && styles.sendDisabled]}
              >
                <Send width={17} height={17} color={palette.white} strokeWidth={2} />
              </Pressable>
            </View>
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
    height: '88%',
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
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  headerCopy: {
    gap: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sortPill: {
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textSecondary,
  },
  listWrap: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
  },
  comment: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 19,
  },
  commentBody: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  commentName: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    color: palette.white,
  },
  creatorBadge: {
    borderRadius: 4,
    backgroundColor: palette.primaryMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.primarySoft,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  creatorBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 6,
    lineHeight: 8,
    letterSpacing: 0.5,
    color: palette.primaryLight,
  },
  pinnedRow: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  pinnedText: {
    fontFamily: Fonts.medium,
    fontSize: 8,
    lineHeight: 10,
    color: palette.textTertiary,
  },
  commentText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.82)',
  },
  commentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 1,
  },
  replyAction: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textTertiary,
  },
  creatorLiked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  creatorLikedText: {
    fontFamily: Fonts.medium,
    fontSize: 9,
    lineHeight: 12,
    color: palette.primaryLight,
  },
  likeButton: {
    alignItems: 'center',
    gap: 3,
    paddingTop: 1,
    minWidth: 30,
    minHeight: 44,
  },
  likeCount: {
    fontFamily: Fonts.displayMedium,
    fontSize: 9,
    lineHeight: 12,
    color: palette.textTertiary,
  },
  viewReplies: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  viewRepliesText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.primaryLight,
  },
  repliesWrap: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 7,
  },
  replyLine: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginLeft: 10,
  },
  replies: {
    flex: 1,
    gap: 12,
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  replyBody: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  replyName: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    color: palette.offWhite,
  },
  replyText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.72)',
  },
  replyHandle: {
    fontFamily: Fonts.medium,
    color: palette.primaryLight,
  },
  replyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empty: {
    paddingTop: 42,
    alignItems: 'center',
    gap: 4,
  },
  replyingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 9,
  },
  replyingHandle: {
    color: palette.primaryLight,
    fontFamily: Fonts.medium,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  inputWrap: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    justifyContent: 'center',
    paddingHorizontal: 13,
  },
  inputWrapExpanded: {
    height: 92,
    justifyContent: 'flex-start',
    paddingTop: 10,
    paddingBottom: 8,
  },
  inputWrapFocused: {
    borderColor: 'rgba(0,82,255,0.7)',
  },
  input: {
    color: palette.white,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    padding: 0,
    outlineWidth: 0,
    // React Native's TextStyle types omit `none`; this is the only value that
    // removes Chrome's native focus ring on web.
    outlineStyle: 'none' as 'solid',
  },
  inputSingleLine: {
    height: 20,
    textAlignVertical: 'center',
  },
  inputMultiline: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.35,
  },
});

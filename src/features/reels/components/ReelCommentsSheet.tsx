import { FlashList } from '@shopify/flash-list';
import {
  Heart,
  HeartSolid,
  NavArrowDown,
  NavArrowUp,
  Send,
  Xmark,
} from 'iconoir-react-native';
import { forwardRef, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  type ScrollViewProps,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  KeyboardChatScrollView,
  type KeyboardChatScrollViewRef,
  KeyboardProvider,
  KeyboardStickyView,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { useSheetDismiss } from '@/features/reels/hooks/useSheetDismiss';
import type {
  CommentReply,
  CommentUser,
  ReelComment,
} from '@/features/reels/domain/commentTypes';
import type { Reel } from '@/features/reels/domain/reelsTypes';
import {
  deleteCommentApi,
  fetchCommentRepliesApi,
  fetchVideoCommentsApi,
  likeCommentApi,
  mapBackendComment,
  mapBackendReply,
  postCommentApi,
  unlikeCommentApi,
} from '@/services/api/socialApi';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { AvatarImages } from '@/shared/data/images';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

type ReelCommentsSheetProps = {
  reel: Reel;
  onClose: () => void;
};

const commentKeyExtractor = (item: ReelComment) => item.id;

const CommentsScrollComponent = forwardRef<KeyboardChatScrollViewRef, ScrollViewProps>(
  function CommentsScrollComponent(props, ref) {
    return (
      <KeyboardChatScrollView
        {...props}
        ref={ref}
        keyboardLiftBehavior="whenAtEnd"
      />
    );
  },
);

export function ReelCommentsSheet({ reel, onClose }: ReelCommentsSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.round(windowHeight * 0.78);
  const { showToast } = useToast();
  const { address } = useWallet();

  const currentUser = useMemo<CommentUser>(() => {
    const savedName = kv.getString(StorageKeys.profileName);
    const savedHandle = kv.getString(StorageKeys.profileHandle);
    const shortAddr = address ? `${address.slice(0, 4)}…${address.slice(-4)}` : 'you';
    return {
      name: savedName || shortAddr,
      handle: savedHandle || shortAddr,
      avatar: AvatarImages.you,
    };
  }, [address]);

  const [threads, setThreads] = useState<ReelComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [replyTo, setReplyTo] = useState<{ commentId: string; handle: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [sort, setSort] = useState<'Top' | 'Newest'>('Top');
  const [inputFocused, setInputFocused] = useState(false);
  const hasNewline = draft.includes('\n');
  const { translateY, panHandlers } = useSheetDismiss(onClose);

  useEffect(() => {
    let active = true;
    fetchVideoCommentsApi(reel.id, reel.author.handle)
      .then((items) => {
        if (!active) return;
        setThreads(items);
        setLoading(false);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unable to load comments.';
        console.error('[comments] Failed to fetch comments:', err);
        if (!active) return;
        setLoading(false);
        setLoadError(msg);
      });
    return () => {
      active = false;
    };
  }, [reel.author.handle, reel.id, reloadTick]);

  const totalComments =
    threads.length + threads.reduce((count, thread) => count + (thread.replies?.length ?? 0), 0);
  const visibleThreads = useMemo(
    () => (sort === 'Top' ? [...threads].sort((a, b) => b.likes - a.likes) : threads),
    [sort, threads],
  );

  // Optimistic comment like / unlike with rollback
  const toggleLike = useCallback(
    (commentId: string) => {
      const target = threads.find((t) => t.id === commentId);
      if (!target || commentId.startsWith('temp-')) return;
      const prevLiked = Boolean(target.liked);
      const prevLikes = target.likes;
      const nextLiked = !prevLiked;

      setThreads((current) =>
        current.map((thread) =>
          thread.id === commentId
            ? {
                ...thread,
                liked: nextLiked,
                likes: Math.max(0, prevLikes + (nextLiked ? 1 : -1)),
              }
            : thread,
        ),
      );

      const req = nextLiked
        ? likeCommentApi(commentId, address)
        : unlikeCommentApi(commentId, address);

      req
        .then((res) => {
          setThreads((current) =>
            current.map((thread) =>
              thread.id === commentId
                ? { ...thread, liked: res.liked, likes: res.likeCount }
                : thread,
            ),
          );
        })
        .catch((err: unknown) => {
          console.error('[comments] Like failed, rolling back:', err);
          setThreads((current) =>
            current.map((thread) =>
              thread.id === commentId
                ? { ...thread, liked: prevLiked, likes: prevLikes }
                : thread,
            ),
          );
          showToast(err instanceof Error ? err.message : 'Could not update like');
        });
    },
    [address, showToast, threads],
  );

  // Optimistic reply like / unlike with rollback
  const toggleReplyLike = useCallback(
    (commentId: string, replyId: string) => {
      const parent = threads.find((t) => t.id === commentId);
      const target = parent?.replies?.find((r) => r.id === replyId);
      if (!target || replyId.startsWith('temp-')) return;
      const prevLiked = Boolean(target.liked);
      const prevLikes = target.likes;
      const nextLiked = !prevLiked;

      setThreads((current) =>
        current.map((thread) =>
          thread.id === commentId
            ? {
                ...thread,
                replies: thread.replies?.map((reply) =>
                  reply.id === replyId
                    ? {
                        ...reply,
                        liked: nextLiked,
                        likes: Math.max(0, prevLikes + (nextLiked ? 1 : -1)),
                      }
                    : reply,
                ),
              }
            : thread,
        ),
      );

      const req = nextLiked
        ? likeCommentApi(replyId, address)
        : unlikeCommentApi(replyId, address);

      req
        .then((res) => {
          setThreads((current) =>
            current.map((thread) =>
              thread.id === commentId
                ? {
                    ...thread,
                    replies: thread.replies?.map((reply) =>
                      reply.id === replyId
                        ? { ...reply, liked: res.liked, likes: res.likeCount }
                        : reply,
                    ),
                  }
                : thread,
            ),
          );
        })
        .catch((err: unknown) => {
          console.error('[comments] Reply like failed, rolling back:', err);
          setThreads((current) =>
            current.map((thread) =>
              thread.id === commentId
                ? {
                    ...thread,
                    replies: thread.replies?.map((reply) =>
                      reply.id === replyId
                        ? { ...reply, liked: prevLiked, likes: prevLikes }
                        : reply,
                    ),
                  }
                : thread,
            ),
          );
          showToast(err instanceof Error ? err.message : 'Could not update like');
        });
    },
    [address, showToast, threads],
  );

  const toggleExpanded = useCallback(
    (commentId: string) => {
      const willOpen = !expanded[commentId];
      setExpanded((current) => ({ ...current, [commentId]: willOpen }));
      if (willOpen && !commentId.startsWith('temp-')) {
        fetchCommentRepliesApi(commentId, reel.author.handle)
          .then((replies) => {
            setThreads((current) =>
              current.map((thread) =>
                thread.id === commentId ? { ...thread, replies } : thread,
              ),
            );
          })
          .catch((err: unknown) => {
            console.error('[comments] Load replies failed:', err);
          });
      }
    },
    [expanded, reel.author.handle],
  );

  // Optimistic delete with rollback
  const handleDeleteComment = useCallback(
    (commentId: string) => {
      const snapshot = threads;
      setThreads((current) => current.filter((t) => t.id !== commentId));

      if (commentId.startsWith('temp-')) return;

      deleteCommentApi(commentId, address).catch((err: unknown) => {
        console.error('[comments] Delete failed, rolling back:', err);
        setThreads(snapshot);
        showToast(err instanceof Error ? err.message : 'Could not delete comment');
      });
    },
    [address, showToast, threads],
  );

  // Optimistic post comment / reply with server reconciliation & rollback
  const submit = useCallback(() => {
    const text = draft.trim();
    if (!text) return;

    setDraft('');

    if (replyTo) {
      const targetId = replyTo.commentId;
      const targetHandle = replyTo.handle;
      const tempId = `temp-reply-${Date.now()}`;
      const optimisticReply: CommentReply = {
        id: tempId,
        user: currentUser,
        text,
        time: 'now',
        likes: 0,
        liked: false,
      };

      setThreads((current) =>
        current.map((thread) =>
          thread.id === targetId
            ? { ...thread, replies: [...(thread.replies ?? []), optimisticReply] }
            : thread,
        ),
      );
      setExpanded((current) => ({ ...current, [targetId]: true }));
      setReplyTo(null);

      postCommentApi({
        videoId: reel.id,
        body: text,
        parentId: targetId,
        walletAddress: address,
      })
        .then((saved) => {
          const mapped = mapBackendReply(saved, reel.author.handle);
          setThreads((current) =>
            current.map((thread) =>
              thread.id === targetId
                ? {
                    ...thread,
                    replies: thread.replies?.map((r) => (r.id === tempId ? mapped : r)),
                  }
                : thread,
            ),
          );
        })
        .catch((err: unknown) => {
          console.error('[comments] Post reply failed, rolling back:', err);
          setThreads((current) =>
            current.map((thread) =>
              thread.id === targetId
                ? {
                    ...thread,
                    replies: thread.replies?.filter((r) => r.id !== tempId),
                  }
                : thread,
            ),
          );
          showToast(
            err instanceof Error ? err.message : `Could not reply to @${targetHandle}`,
          );
        });
    } else {
      const tempId = `temp-comment-${Date.now()}`;
      const optimisticComment: ReelComment = {
        id: tempId,
        user: currentUser,
        text,
        time: 'now',
        likes: 0,
        liked: false,
        replies: [],
      };

      setThreads((current) => [optimisticComment, ...current]);

      postCommentApi({
        videoId: reel.id,
        body: text,
        walletAddress: address,
      })
        .then((saved) => {
          const mapped = mapBackendComment(saved, reel.author.handle);
          setThreads((current) =>
            current.map((t) => (t.id === tempId ? mapped : t)),
          );
        })
        .catch((err: unknown) => {
          console.error('[comments] Post comment failed, rolling back:', err);
          setThreads((current) => current.filter((t) => t.id !== tempId));
          showToast(err instanceof Error ? err.message : 'Could not post comment');
        });
    }
  }, [address, currentUser, draft, reel.author.handle, reel.id, replyTo, showToast]);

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

  const renderScrollComponent = useCallback(
    (props: ScrollViewProps) => <CommentsScrollComponent {...props} />,
    [],
  );

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <View style={styles.host}>
          <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close comments" />
          <Animated.View
            style={[
              styles.sheet,
              {
                height: sheetHeight,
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
              {loading ? (
                <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator color={palette.primary} />
                  <AppText variant="caption" color="textTertiary">
                    Loading comments…
                  </AppText>
                </View>
              ) : loadError ? (
                <View style={{ paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center', gap: 10 }}>
                  <AppText variant="caption" color="danger" align="center">
                    {loadError}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setLoading(true);
                      setReloadTick((t) => t + 1);
                    }}
                    style={styles.sortPill}
                  >
                    <AppText style={styles.sortText}>Retry</AppText>
                  </Pressable>
                </View>
              ) : (
                <FlashList
                  data={visibleThreads}
                  keyExtractor={commentKeyExtractor}
                  renderScrollComponent={renderScrollComponent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="interactive"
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
                        {item.user.handle === currentUser.handle ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Delete comment"
                            onPress={() => handleDeleteComment(item.id)}
                          >
                            <AppText style={[styles.replyAction, { color: palette.red }]}>
                              Delete
                            </AppText>
                          </Pressable>
                        ) : null}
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
              />
              )}
            </View>

            <KeyboardStickyView
              offset={{ closed: 0, opened: insets.bottom }}
              style={[
                styles.composerContainer,
                { paddingBottom: Math.max(insets.bottom + 8, 14) },
              ]}
            >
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
                <Avatar source={currentUser.avatar} size={30} />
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
            </KeyboardStickyView>
          </Animated.View>
        </View>
      </KeyboardProvider>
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
  sheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: '#0E0E10',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingTop: 9,
    overflow: 'hidden',
  },
  composerContainer: {
    backgroundColor: '#0E0E10',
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

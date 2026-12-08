import { useRouter } from 'expo-router';
import { Xmark } from 'iconoir-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { Avatar } from '@/design/components/Avatar';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import {
  fetchUserFollowers,
  fetchUserFollowing,
  type BackendProfile,
} from '@/services/api/profileApi';
import { followCreatorApi, unfollowCreatorApi } from '@/services/api/socialApi';
import { AvatarImages } from '@/shared/data/images';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

export type FollowListTab = 'followers' | 'following';

type FollowListModalProps = {
  visible: boolean;
  username: string;
  initialTab: FollowListTab;
  onClose: () => void;
};

const keyExtractor = (item: BackendProfile) => item.id;

export function FollowListModal({
  visible,
  username,
  initialTab,
  onClose,
}: FollowListModalProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { address } = useWallet();

  const [overrideTab, setOverrideTab] = useState<FollowListTab | null>(null);
  const tab = overrideTab ?? initialTab;
  const [items, setItems] = useState<BackendProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const handleClose = useCallback(() => {
    setOverrideTab(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!visible || !username) return;
    let active = true;
    const loader =
      tab === 'followers'
        ? fetchUserFollowers(username)
        : fetchUserFollowing(username);

    loader
      .then((rows) => {
        if (!active) return;
        setItems(rows);
        setLoading(false);
        setError(null);
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : `Unable to load ${tab}.`;
        console.error(`[follow-list] Failed to load ${tab}:`, err);
        if (!active) return;
        setLoading(false);
        setError(msg);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, tab, username, visible]);

  const handleToggleFollow = useCallback(
    (target: BackendProfile) => {
      const prev = Boolean(target.isFollowing);
      const next = !prev;

      // Optimistic update
      setItems((current) =>
        current.map((row) =>
          row.id === target.id ? { ...row, isFollowing: next } : row,
        ),
      );

      const req = next
        ? followCreatorApi(target.username, address)
        : unfollowCreatorApi(target.username, address);

      req.catch((err: unknown) => {
        console.error('[follow-list] Toggle follow failed, rolling back:', err);
        setItems((current) =>
          current.map((row) =>
            row.id === target.id ? { ...row, isFollowing: prev } : row,
          ),
        );
        showToast(err instanceof Error ? err.message : 'Could not update follow');
      });
    },
    [address, showToast],
  );

  const renderItem = useCallback(
    ({ item }: { item: BackendProfile }) => {
      const isMe = item.walletAddress === address;
      return (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            handleClose();
            router.push({
              pathname: '/(app)/user/[handle]',
              params: { handle: item.username },
            } as never);
          }}
          style={styles.row}
        >
          <Avatar
            source={item.avatarUrl ? { uri: item.avatarUrl } : AvatarImages.you}
            size={42}
          />
          <View style={styles.rowCopy}>
            <AppText style={styles.rowName} numberOfLines={1}>
              {item.displayName || item.username}
            </AppText>
            <AppText variant="caption" color="textTertiary" numberOfLines={1}>
              @{item.username}
            </AppText>
          </View>
          {!isMe ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => handleToggleFollow(item)}
              style={[
                styles.followBtn,
                item.isFollowing && styles.followingBtn,
              ]}
            >
              <AppText
                style={[
                  styles.followBtnText,
                  item.isFollowing && styles.followingBtnText,
                ]}
              >
                {item.isFollowing ? 'Following' : 'Follow'}
              </AppText>
            </Pressable>
          ) : null}
        </Pressable>
      );
    },
    [address, handleClose, handleToggleFollow, router],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={styles.header}>
          <AppText variant="subtitle">@{username}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={handleClose}
            style={styles.closeBtn}
          >
            <Xmark width={20} height={20} color={palette.white} strokeWidth={2} />
          </Pressable>
        </View>

        <View style={styles.tabs}>
          {(['followers', 'following'] as const).map((t) => {
            const active = tab === t;
            return (
              <Pressable
                key={t}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setLoading(true);
                  setOverrideTab(t);
                }}
                style={[styles.tab, active && styles.tabActive]}
              >
                <AppText style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {t === 'followers' ? 'Followers' : 'Following'}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <View style={styles.center}>
            <AppText variant="caption" color="danger" align="center">
              {error}
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLoading(true);
                setReloadTick((n) => n + 1);
              }}
              style={styles.retryBtn}
            >
              <AppText variant="caption" color="white">
                Retry
              </AppText>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={palette.primary} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.center}>
                <AppText variant="body" color="textSecondary">
                  {tab === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
                </AppText>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: palette.primary,
  },
  tabLabel: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: palette.textTertiary,
  },
  tabLabelActive: {
    fontFamily: Fonts.semibold,
    color: palette.white,
  },
  list: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: palette.white,
  },
  followBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.primary,
  },
  followingBtn: {
    backgroundColor: palette.surfaceSoft,
    borderWidth: 1,
    borderColor: palette.borderStrong,
  },
  followBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: palette.white,
  },
  followingBtnText: {
    color: palette.textSecondary,
  },
  center: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  retryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: palette.primary,
  },
});

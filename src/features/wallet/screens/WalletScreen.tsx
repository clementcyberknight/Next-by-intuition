import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { BalanceCard } from '@/features/wallet/components/BalanceCard';
import { ClaimPayoutSheet } from '@/features/wallet/components/ClaimPayoutSheet';
import { PositionRow } from '@/features/wallet/components/PositionRow';
import { TokenRow } from '@/features/wallet/components/TokenRow';
import { WalletActions } from '@/features/wallet/components/WalletActions';
import { WalletHeader } from '@/features/wallet/components/WalletHeader';
import { WalletTabs, type WalletTab } from '@/features/wallet/components/WalletTabs';
import type { WalletToken } from '@/features/wallet/data/tokens';
import type { PaperPosition } from '@/features/wallet/domain/walletTypes';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

type Row =
  | { kind: 'token'; id: string; token: WalletToken }
  | { kind: 'position'; id: string; position: PaperPosition };

const keyExtractor = (item: Row) => item.id;

export function WalletScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { address, summary, tokens, positions, walletError, refreshSolBalance } = useWallet();
  const [tab, setTab] = useState<WalletTab>('Positions');
  const [selectedPosition, setSelectedPosition] = useState<PaperPosition | null>(null);
  const { refreshing, onRefresh } = usePullToRefresh(refreshSolBalance);

  const handleOpenHistory = useCallback(() => {
    router.push('/(app)/history' as never);
  }, [router]);

  const rows = useMemo<Row[]>(() => {
    if (tab === 'Tokens') {
      return tokens.map((token) => ({
        kind: 'token' as const,
        id: `token-${token.id}`,
        token,
      }));
    }

    return positions.map((position) => ({
      kind: 'position' as const,
      id: position.id,
      position,
    }));
  }, [positions, tab, tokens]);

  const header = useMemo(
    () => (
      <View>
        <WalletHeader address={address} onOpenHistory={handleOpenHistory} />
        <BalanceCard summary={summary} />
        {walletError ? (
          <View style={styles.errorBanner}>
            <AppText variant="caption" color="danger" style={styles.errorText}>
              {walletError}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry wallet sync"
              onPress={() => void refreshSolBalance()}
              style={styles.retryBtn}
            >
              <AppText variant="caption" color="white">
                Retry
              </AppText>
            </Pressable>
          </View>
        ) : null}
        <WalletActions />
        <WalletTabs active={tab} onChange={setTab} />
      </View>
    ),
    [address, handleOpenHistory, refreshSolBalance, summary, tab, walletError],
  );

  const emptyState = useMemo(
    () => (
      <View style={styles.empty}>
        <AppText style={styles.emptyTitle}>
          {tab === 'Positions' ? 'No positions yet' : 'No tokens yet'}
        </AppText>
        <AppText variant="caption" color="textTertiary" align="center">
          {tab === 'Positions'
            ? 'Your Jupiter prediction positions will appear here.'
            : 'Tokens held in your Solana wallet will appear here.'}
        </AppText>
      </View>
    ),
    [tab],
  );

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      if (item.kind === 'token') {
        return (
          <TokenRow
            token={item.token}
            onPress={() => showToast(`${item.token.symbol} · ${item.token.amount}`)}
          />
        );
      }

      return (
        <PositionRow
          position={item.position}
          onPress={() => setSelectedPosition(item.position)}
        />
      );
    },
    [showToast],
  );

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <FlashList
        data={rows}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.primary}
            colors={[palette.primary]}
            progressBackgroundColor={palette.surface}
          />
        }
        renderItem={renderItem}
      />

      <ClaimPayoutSheet
        position={selectedPosition}
        onClose={() => setSelectedPosition(null)}
        onViewMarket={(marketId) =>
          router.push({
            pathname: '/(app)/market/[id]',
            params: { id: marketId },
          } as never)
        }
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 112,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: palette.redMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 97, 114, 0.28)',
  },
  errorText: {
    flex: 1,
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  empty: {
    paddingVertical: 34,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.displayMedium,
    fontSize: 16,
    lineHeight: 21,
    color: palette.white,
  },
});

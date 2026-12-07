import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { AppScreen } from '@/design/components/AppScreen';
import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { BalanceCard } from '@/features/wallet/components/BalanceCard';
import { PositionRow } from '@/features/wallet/components/PositionRow';
import { TokenRow } from '@/features/wallet/components/TokenRow';
import { WalletActions } from '@/features/wallet/components/WalletActions';
import { WalletHeader } from '@/features/wallet/components/WalletHeader';
import { WalletTabs, type WalletTab } from '@/features/wallet/components/WalletTabs';
import { WALLET_TOKENS } from '@/features/wallet/data/tokens';
import type { PaperPosition } from '@/features/wallet/domain/walletTypes';
import { usePullToRefresh } from '@/shared/hooks/usePullToRefresh';
import { useToast } from '@/shared/providers/ToastProvider';
import { useWallet } from '@/shared/providers/WalletProvider';

type Row =
  | { kind: 'token'; id: string; token: (typeof WALLET_TOKENS)[number] }
  | { kind: 'position'; id: string; position: PaperPosition };

export function WalletScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { address, summary, positions, refreshSolBalance } = useWallet();
  const [tab, setTab] = useState<WalletTab>('Positions');
  const { refreshing, onRefresh } = usePullToRefresh(refreshSolBalance);

  const rows = useMemo<Row[]>(() => {
    if (tab === 'Tokens') {
      return WALLET_TOKENS.map((token) => ({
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
  }, [positions, tab]);

  const header = (
    <View>
      <WalletHeader
        address={address}
        onOpenHistory={() => router.push('/(app)/history' as never)}
      />
      <BalanceCard summary={summary} />
      <WalletActions />
      <WalletTabs active={tab} onChange={setTab} />
    </View>
  );

  const emptyState = (
    <View style={styles.empty}>
      <AppText style={styles.emptyTitle}>
        {tab === 'Positions' ? 'No positions yet' : 'No tokens yet'}
      </AppText>
      <AppText variant="caption" color="textTertiary" align="center">
        {tab === 'Positions'
          ? 'Your prediction positions will appear here.'
          : 'Tokens held in your Solana wallet will appear here.'}
      </AppText>
    </View>
  );

  return (
    <AppScreen edges={['top']} style={styles.screen}>
      <FlashList
        data={rows}
        keyExtractor={(item) => item.id}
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
        renderItem={({ item }) => {
          if (item.kind === 'token') {
            return (
              <TokenRow
                token={item.token}
                onPress={() => showToast(`${item.token.symbol} details coming next`)}
              />
            );
          }

          return (
            <PositionRow
              position={item.position}
              onPress={() =>
                router.push({
                  pathname: '/(app)/market/[id]',
                  params: { id: item.position.marketId },
                } as never)
              }
            />
          );
        }}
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

import { XmarkCircle } from 'iconoir-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { WalletSheetHeader } from '@/features/wallet/components/WalletSheetHeader';
import { TokenIcon } from '@/features/wallet/components/TokenIcon';
import type { TradeToken } from '@/features/wallet/data/tradeTokens';
import { formatDollar } from '@/features/wallet/domain/amounts';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type TokenPickerModalProps = {
  visible: boolean;
  tokens: TradeToken[];
  onClose: () => void;
  onSelectToken: (token: TradeToken) => void;
  mode?: 'input' | 'output';
};

export const TokenPickerModal = memo(function TokenPickerModal({
  visible,
  tokens,
  onClose,
  onSelectToken,
  mode = 'output',
}: TokenPickerModalProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) setQuery('');
  }, [visible]);

  const visibleTokens = useMemo(() => {
    let base = tokens;

    if (mode === 'input') {
      const held = tokens.filter((token) => token.amount > 0);
      base = held.length > 0 ? held : tokens;
    }

    const q = query.trim().toLowerCase();
    if (q.length === 0) return base;

    return base.filter(
      (token) =>
        token.symbol.toLowerCase().includes(q) || token.name.toLowerCase().includes(q)
    );
  }, [tokens, mode, query]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
        <WalletSheetHeader title="Select Token" onClose={onClose} />

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search token name or symbol"
              placeholderTextColor="rgba(255, 255, 255, 0.35)"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.searchInput}
              selectionColor={palette.primary}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                <XmarkCircle width={18} height={18} color="rgba(255, 255, 255, 0.45)" strokeWidth={1.8} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
        >
          {visibleTokens.length === 0 ? (
            <View style={styles.empty}>
              <AppText style={styles.emptyText}>No tokens found</AppText>
            </View>
          ) : null}

          {visibleTokens.map((token) => (
            <Pressable
              key={token.id}
              accessibilityRole="button"
              accessibilityLabel={`${token.name} ${token.symbol}`}
              onPress={() => onSelectToken(token)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <TokenIcon glyph={token.glyph} color={token.color} size={44} />

              <View style={styles.middleColumn}>
                <View style={styles.titleRow}>
                  <AppText style={styles.tokenName} numberOfLines={1}>
                    {token.name}
                  </AppText>
                  <AppText style={styles.ticker} numberOfLines={1}>
                    {token.symbol}
                  </AppText>
                </View>
                <AppText style={styles.metaText}>{formatDollar(token.price)}</AppText>
              </View>

              <View style={styles.rightColumn}>
                <AppText style={styles.balanceText} numberOfLines={1}>
                  {formatDollar(token.amount * token.price)}
                </AppText>
                <View style={styles.balanceRow}>
                  <AppText style={styles.balanceLabel}>BAL</AppText>
                  <AppText style={styles.balanceValue}>{token.amount}</AppText>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  searchInputContainer: {
    height: 47,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: Fonts.displayRegular,
    fontSize: 18,
    color: palette.white,
    outlineWidth: 0,
    outlineStyle: 'none' as 'solid',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  middleColumn: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexShrink: 1,
  },
  tokenName: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: palette.white,
    flexShrink: 1,
  },
  ticker: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: 'rgba(255, 255, 255, 0.40)',
    flexShrink: 0,
  },
  metaText: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: palette.white,
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  balanceText: {
    fontFamily: Fonts.displayRegular,
    fontSize: 16,
    lineHeight: 19,
    color: palette.white,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  balanceLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: palette.primary,
  },
  balanceValue: {
    fontFamily: Fonts.displayRegular,
    fontSize: 12,
    lineHeight: 14,
    color: palette.primary,
  },
  empty: {
    paddingTop: 48,
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.75,
  },
});

import { ScrollView, StyleSheet } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import { Radius } from '@/design/foundations/radius';
import type { MarketCategory } from '@/features/predict/domain/types';

type CategoryTabsProps = {
  categories: MarketCategory[];
  active: MarketCategory;
  onChange: (category: MarketCategory) => void;
};

export function CategoryTabs({ categories, active, onChange }: CategoryTabsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      style={styles.scroll}
    >
      {categories.map((category) => {
        const selected = active === category;
        return (
          <PressableScale
            key={category}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(category)}
            style={[styles.tab, selected && styles.activeTab]}
          >
            <AppText style={[styles.label, selected && styles.activeLabel]}>
              {category}
            </AppText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginHorizontal: -16,
  },
  content: {
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 2,
  },
  tab: {
    height: 36,
    paddingHorizontal: 15,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: palette.offWhite,
    borderColor: palette.offWhite,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: palette.textSecondary,
  },
  activeLabel: {
    color: palette.black,
    fontFamily: Fonts.semibold,
  },
});

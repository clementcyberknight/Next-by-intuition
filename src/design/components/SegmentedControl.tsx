import { StyleSheet, View } from 'react-native';

import { AppText } from '@/design/components/AppText';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Radius } from '@/design/foundations/radius';

type Option<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  compact?: boolean;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  compact = false,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.wrap, compact && styles.compactWrap]}>
      {options.map((option) => {
        const active = option.value === value;

        return (
          <PressableScale
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            style={[
              styles.item,
              compact && styles.compactItem,
              active && styles.activeItem,
            ]}
          >
            <AppText
              variant="labelSmall"
              style={[styles.label, active && styles.activeLabel]}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: Radius.pill,
    padding: 3,
    gap: 2,
  },
  compactWrap: {
    padding: 2,
  },
  item: {
    paddingHorizontal: 15,
    height: 34,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactItem: {
    height: 28,
    paddingHorizontal: 11,
  },
  activeItem: {
    backgroundColor: palette.offWhite,
  },
  label: {
    color: palette.textTertiary,
    fontFamily: 'Onest-Medium',
  },
  activeLabel: {
    color: palette.black,
  },
});

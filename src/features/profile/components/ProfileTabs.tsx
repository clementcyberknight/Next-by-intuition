import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type ProfileTabsProps<T extends string> = {
  tabs: readonly T[];
  activeTab: T;
  onChangeTab: (tab: T) => void;
};

/**
 * Glide, not hop. One shared "position" value (measured in tab indexes) drives
 * both the underline and the label tint, so the two are always in sync while
 * the spring settles.
 */
const SPRING = {
  // Critical-ish damping: it lands without a visible bounce, then settles fast.
  damping: 22,
  stiffness: 240,
  mass: 1,
} as const;

const MUTED_LABEL = 'rgba(255,255,255,0.45)';
const ACTIVE_LABEL = palette.white;

function TabLabel({
  label,
  index,
  position,
}: {
  label: string;
  index: number;
  position: SharedValue<number>;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      position.value,
      [index - 1, index, index + 1],
      [MUTED_LABEL, ACTIVE_LABEL, MUTED_LABEL]
    ),
  }));

  return (
    <Animated.Text numberOfLines={1} style={[styles.label, animatedStyle]}>
      {label}
    </Animated.Text>
  );
}

export function ProfileTabs<T extends string>({
  tabs,
  activeTab,
  onChangeTab,
}: ProfileTabsProps<T>) {
  const [barWidth, setBarWidth] = useState(0);
  const activeIndex = Math.max(tabs.indexOf(activeTab), 0);
  const position = useSharedValue(activeIndex);
  const tabWidth = tabs.length > 0 ? barWidth / tabs.length : 0;

  useEffect(() => {
    position.value = withSpring(activeIndex, SPRING);
  }, [activeIndex, position]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * tabWidth }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  return (
    <View style={styles.bar} onLayout={handleLayout}>
      {tabs.map((tab, index) => (
        <Pressable
          key={tab}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === activeTab }}
          onPress={() => onChangeTab(tab)}
          style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
        >
          <TabLabel label={tab} index={index} position={position} />
        </Pressable>
      ))}

      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: tabWidth }, indicatorStyle]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 19,
  },
  indicator: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: palette.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});

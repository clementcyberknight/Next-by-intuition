import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { PressableScale } from '@/design/components/PressableScale';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';
import type { OnboardingSlide } from '@/features/onboarding/data/slides';
import { ONBOARDING_SLIDES } from '@/features/onboarding/data/slides';
import { StorageKeys } from '@/services/storage/keys';
import { kv } from '@/services/storage/mmkv';
import { successFeedback } from '@/shared/utils/feedback';

// expo-image wrapped so Reanimated can drive the per-slide cross-fade.
const AnimatedImage = Animated.createAnimatedComponent(Image);

type HeroPhotoProps = {
  slide: OnboardingSlide;
  index: number;
  width: number;
  scrollX: SharedValue<number>;
};

/** Full-bleed slide photo; the active one is fully opaque and neighbours fade out. */
function HeroPhoto({ slide, index, width, scrollX }: HeroPhotoProps) {
  const photoStyle = useAnimatedStyle(() => {
    const page = scrollX.value / Math.max(width, 1);
    const distance = Math.abs(page - index);

    return {
      opacity: interpolate(distance, [0, 0.7], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          scale: interpolate(distance, [0, 1], [1.03, 1.12], Extrapolation.CLAMP),
        },
      ],
    };
  });

  return (
    <AnimatedImage
      source={slide.image}
      contentFit="cover"
      contentPosition="top"
      style={[StyleSheet.absoluteFill, photoStyle]}
    />
  );
}

type SlidePageProps = {
  slide: OnboardingSlide;
  index: number;
  width: number;
  top: number;
  scrollX: SharedValue<number>;
  copyIn: SharedValue<number>;
  reducedMotion: boolean;
};

function SlidePage({ slide, index, width, top, scrollX, copyIn, reducedMotion }: SlidePageProps) {
  const copyStyle = useAnimatedStyle(() => {
    const page = scrollX.value / Math.max(width, 1);
    const distance = Math.abs(page - index);
    const opacity = interpolate(distance, [0, 0.7], [1, 0], Extrapolation.CLAMP);

    if (reducedMotion) {
      return { opacity: opacity * copyIn.value };
    }

    const drift = interpolate(distance, [0, 0.7], [0, 18], Extrapolation.CLAMP);

    return {
      opacity: opacity * copyIn.value,
      transform: [{ translateY: drift + (1 - copyIn.value) * 22 }],
    };
  });

  return (
    <View style={{ width }}>
      <View style={{ height: top }} />
      <Animated.View style={[styles.copy, copyStyle]}>
        <AppText variant="displayMedium" style={styles.title}>
          {slide.title}
        </AppText>
        <AppText variant="body" color="textSecondary" style={styles.description}>
          {slide.description}
        </AppText>
      </Animated.View>
    </View>
  );
}

function PageDot({
  index,
  width,
  scrollX,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
}) {
  const dotStyle = useAnimatedStyle(() => {
    const page = scrollX.value / Math.max(width, 1);
    const distance = Math.abs(page - index);

    return {
      width: interpolate(distance, [0, 1], [26, 7], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(
        distance,
        [0, 1],
        [palette.primary, 'rgba(255,255,255,0.16)']
      ),
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useSharedValue(0);
  const artIn = useSharedValue(0);
  const copyIn = useSharedValue(0);
  const [index, setIndex] = useState(0);

  const heroRegion = Math.round(height * 0.46);
  const lastIndex = ONBOARDING_SLIDES.length - 1;
  const isLast = index === lastIndex;
  const current = ONBOARDING_SLIDES[index] ?? ONBOARDING_SLIDES[0];

  useEffect(() => {
    if (reducedMotion) {
      artIn.value = 1;
      copyIn.value = 1;
      return;
    }

    artIn.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    copyIn.value = withDelay(160, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [artIn, copyIn, reducedMotion]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  // The hero photos cross-fade between slides, so the wrapper only carries the
  // page-load entrance.
  const artStyle = useAnimatedStyle(() => ({
    opacity: artIn.value,
    transform: [{ scale: 0.98 + artIn.value * 0.02 }],
  }));

  const finish = () => {
    kv.set(StorageKeys.hasSeenIntro, true);
    successFeedback();
    router.replace('/(app)/(tabs)');
  };

  const handleNext = () => {
    if (isLast) {
      finish();
      return;
    }

    const next = index + 1;
    setIndex(next);
    scrollRef.current?.scrollTo({ x: next * width, animated: !reducedMotion });
  };

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
    setIndex(Math.max(0, Math.min(next, lastIndex)));
  };

  return (
    <View style={styles.screen}>
      <Animated.View
        pointerEvents="none"
        style={[styles.art, { height: heroRegion }, artStyle]}
      >
        {ONBOARDING_SLIDES.map((slide, slideIndex) => (
          <HeroPhoto
            key={slide.id}
            slide={slide}
            index={slideIndex}
            width={width}
            scrollX={scrollX}
          />
        ))}
        <LinearGradient
          colors={[
            'rgba(0,0,0,0.55)',
            'rgba(0,0,0,0.04)',
            'rgba(0,0,0,0.4)',
            palette.black,
          ]}
          locations={[0, 0.24, 0.74, 1]}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['rgba(0,82,255,0)', 'rgba(0,82,255,0.16)', 'rgba(0,82,255,0)']}
          locations={[0, 0.62, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleMomentumEnd}
        style={styles.pager}
      >
        {ONBOARDING_SLIDES.map((slide, slideIndex) => (
          <SlidePage
            key={slide.id}
            slide={slide}
            index={slideIndex}
            width={width}
            top={heroRegion}
            scrollX={scrollX}
            copyIn={copyIn}
            reducedMotion={reducedMotion}
          />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.dots}>
          {ONBOARDING_SLIDES.map((slide, dotIndex) => (
            <PageDot key={slide.id} index={dotIndex} width={width} scrollX={scrollX} />
          ))}
        </View>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={current.ctaLabel}
          onPress={handleNext}
          scaleTo={0.96}
          style={styles.cta}
        >
          <AppText style={styles.ctaLabel}>{current.ctaLabel}</AppText>
        </PressableScale>
      </View>

      {!isLast ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          onPress={finish}
          hitSlop={12}
          style={[styles.skip, { top: insets.top + 10 }]}
        >
          <AppText style={styles.skipText}>Skip</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.black,
  },
  art: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pager: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  copy: {
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 14,
  },
  title: {
    color: palette.white,
  },
  description: {
    maxWidth: 330,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 18,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 8,
  },
  dot: {
    height: 7,
    borderRadius: 999,
  },
  cta: {
    height: 56,
    width: '100%',
    borderRadius: 18,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: 0.1,
    color: palette.white,
  },
  skip: {
    position: 'absolute',
    right: 20,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.82)',
  },
});

import type { ImageSource } from 'expo-image';

export type OnboardingSlide = {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  image: ImageSource;
};

export const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'trade-whats-next',
    title: 'Trade what\nhappens next.',
    description:
      'Buy and sell on real-world outcomes. Odds move as the crowd updates, and every position settles on the truth.',
    ctaLabel: 'Continue',
    image: require('@/assets/onboarding/girl-in-car.jpg') as ImageSource,
  },
  {
    id: 'copy-the-best',
    title: 'Copy the traders\nwho actually win.',
    description:
      'Follow a wallet, mirror every fill, and see the receipts. No calls, no screenshots, no vibes.',
    ctaLabel: 'Continue',
    image: require('@/assets/onboarding/happy girls.jpg') as ImageSource,
  },
  {
    id: 'feed-is-market',
    title: 'Your feed\nis the market.',
    description:
      'Scroll reels from real traders, open the trade behind any post, and take the other side in one tap.',
    ctaLabel: 'Get started',
    image: require('@/assets/onboarding/happy-family.jpg') as ImageSource,
  },
];

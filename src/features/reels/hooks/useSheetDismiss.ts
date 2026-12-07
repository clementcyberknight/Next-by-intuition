import { useMemo, useState } from 'react';
import { Animated, PanResponder } from 'react-native';

/**
 * Drag-to-dismiss behavior for the bottom comment sheet.
 * The handle is the only drag surface, so the comment list stays scrollable.
 */
export function useSheetDismiss(onClose: () => void) {
  const [translateY] = useState(() => new Animated.Value(0));

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dy > 5 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          gesture.dy > 5 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_event, gesture) => {
          if (gesture.dy > 0) translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dy > 110 || gesture.vy > 0.9) {
            Animated.timing(translateY, {
              toValue: 900,
              duration: 180,
              useNativeDriver: true,
            }).start(onClose);
            return;
          }

          Animated.spring(translateY, {
            toValue: 0,
            speed: 24,
            bounciness: 0,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            speed: 24,
            bounciness: 0,
            useNativeDriver: true,
          }).start();
        },
      }),
    [onClose, translateY]
  );

  return {
    translateY,
    panHandlers: panResponder.panHandlers,
  };
}

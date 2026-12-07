import { CheckCircle, WarningTriangle } from 'iconoir-react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Radius } from '@/design/foundations/radius';

type ToastTone = 'success' | 'error';
type ToastContextValue = {
  showToast: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/** Baseline gap above the bottom edge; the device's bottom inset is added on top. */
const TOAST_BOTTOM = 104;

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(16));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ message, tone });

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          speed: 24,
          bounciness: 5,
        }),
      ]).start();

      timer.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 10,
            duration: 180,
            useNativeDriver: true,
          }),
        ]).start(() => setToast(null));
      }, 2200);
    },
    [opacity, translateY]
  );

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <View
          pointerEvents="none"
          style={[styles.host, { bottom: TOAST_BOTTOM + insets.bottom }]}
        >
          <Animated.View
            style={[
              styles.toast,
              {
                opacity,
                transform: [{ translateY }],
                borderColor:
                  toast.tone === 'success' ? palette.primarySoft : palette.redMuted,
              },
            ]}
          >
            {toast.tone === 'success' ? (
              <CheckCircle width={18} height={18} color={palette.primary} strokeWidth={1.8} />
            ) : (
              <WarningTriangle width={18} height={18} color={palette.red} strokeWidth={1.8} />
            )}
            <AppText variant="label" style={styles.text}>
              {toast.message}
            </AppText>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: TOAST_BOTTOM,
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(22,22,25,0.97)',
    borderWidth: 1,
    maxWidth: 440,
  },
  text: {
    color: palette.offWhite,
    flexShrink: 1,
  },
});

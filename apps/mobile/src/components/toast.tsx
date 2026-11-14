import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { FullWindowOverlay } from 'react-native-screens';
import Animated, {
  FadeInUp,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

interface ToastItem {
  id: number;
  message: string;
}

interface ToastContextValue {
  show: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const DISMISS_DISTANCE = 24;
const DISMISS_VELOCITY = 400;

const exiting = () => {
  'worklet';
  return {
    initialValues: { transform: [{ translateY: 0 }], opacity: 1 },
    animations: {
      transform: [{ translateY: withTiming(-120, { duration: 180 }) }],
      opacity: withTiming(0, { duration: 180 }),
    },
  };
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  const theme = useTheme();
  const translateY = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      translateY.value = e.translationY < 0 ? e.translationY : e.translationY * 0.2;
    })
    .onEnd((e) => {
      if (e.translationY < -DISMISS_DISTANCE || e.velocityY < -DISMISS_VELOCITY) {
        runOnJS(onDismiss)(item.id);
      } else {
        translateY.value = withSpring(0);
      }
    });

  const fade = (y: number) => {
    'worklet';
    return Math.max(1 + Math.min(y, 0) / 120, 0);
  };

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: fade(translateY.value),
  }));

  return (
    <Animated.View entering={FadeInUp.duration(200)} exiting={exiting} style={styles.slot}>
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            styles.toast,
            { backgroundColor: theme.colors.raised, borderColor: theme.colors.border },
            animated,
          ]}
        >
          <AppText variant="bodyMedium">{item.message}</AppText>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, message }]);
      setTimeout(() => dismiss(id), 3200);
    },
    [dismiss],
  );

  const host = (
    <View style={[styles.host, { top: insets.top + 8 }]} pointerEvents="box-none">
      {toasts.map((t) => (
        <ToastCard key={t.id} item={t} onDismiss={dismiss} />
      ))}
    </View>
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {Platform.OS === 'ios' ? (
        <FullWindowOverlay>
          <GestureHandlerRootView style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {host}
          </GestureHandlerRootView>
        </FullWindowOverlay>
      ) : (
        host
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    gap: 8,
    alignItems: 'center',
  },
  slot: {
    maxWidth: '100%',
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: '100%',
  },
});

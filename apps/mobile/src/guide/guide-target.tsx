import { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme-provider';
import { GuideStepId, useTaskGuide } from './task-guide';

interface GuideTargetProps {
  step: GuideStepId;
  when?: boolean;
  radius?: number;
  tint?: 'brand' | 'light';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function GuideTarget({ step, when = true, radius = 12, tint = 'brand', style, children }: GuideTargetProps) {
  const activeStep = useTaskGuide((s) => s.active?.stepId);
  const on = when && activeStep === step;

  return (
    <View style={style}>
      {children}
      {on ? <Pulse radius={radius} tint={tint} /> : null}
    </View>
  );
}

function Pulse({ radius, tint }: { radius: number; tint: 'brand' | 'light' }) {
  const theme = useTheme();
  const opacity = useSharedValue(0.15);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const backgroundColor = tint === 'light' ? 'rgba(255,255,255,0.35)' : theme.colors.brandSubtle;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFillObject, { borderRadius: radius, backgroundColor }, animated]}
    />
  );
}

import { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme-provider';
import { GuideStepId, useTaskGuide } from './task-guide';

interface GuideTargetProps {
  step: GuideStepId;
  when?: boolean;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function GuideTarget({ step, when = true, radius = 12, style, children }: GuideTargetProps) {
  const activeStep = useTaskGuide((s) => s.active?.stepId);
  const on = when && activeStep === step;

  return (
    <View style={style}>
      {children}
      {on ? <Pulse radius={radius} /> : null}
    </View>
  );
}

function Pulse({ radius }: { radius: number }) {
  const theme = useTheme();
  const opacity = useSharedValue(0.25);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pulse,
        { borderRadius: radius, borderColor: theme.colors.brand, backgroundColor: theme.colors.brandSubtle },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pulse: { position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderWidth: 2 },
});

import { useEffect, useRef } from 'react';
import { GestureResponderEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme-provider';
import { GuideStepId, useTaskGuide } from './task-guide';
import { hasZones, isInside, measureZones, registerZone, unregisterZone } from './guide-zones';

function useZone(active: boolean) {
  const ref = useRef<View>(null);
  const idRef = useRef(`zone-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    if (!active) return;
    const id = idRef.current;
    registerZone(id, (cb) => {
      if (!ref.current) {
        cb(null);
        return;
      }
      ref.current.measureInWindow((x, y, width, height) => cb({ x, y, width, height }));
    });
    return () => unregisterZone(id);
  }, [active]);

  return ref;
}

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
  const ref = useZone(on);

  return (
    <View ref={ref} style={style} collapsable={false}>
      {children}
      {on ? <Pulse radius={radius} tint={tint} /> : null}
    </View>
  );
}

export function GuideSafe({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const active = useTaskGuide((s) => !!s.active);
  const ref = useZone(active);
  return (
    <View ref={ref} style={style} collapsable={false}>
      {children}
    </View>
  );
}

export function GuideTouchBoundary({ children }: { children: React.ReactNode }) {
  function onCapture(e: GestureResponderEvent): boolean {
    const guide = useTaskGuide.getState().active;
    if (!guide || !hasZones()) return false;
    const { pageX, pageY } = e.nativeEvent;
    measureZones().then((rects) => {
      if (rects.length === 0) return;
      if (!isInside(rects, pageX, pageY) && useTaskGuide.getState().active === guide) {
        useTaskGuide.getState().clear();
      }
    });
    return false;
  }

  return (
    <View style={{ flex: 1 }} onStartShouldSetResponderCapture={onCapture}>
      {children}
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

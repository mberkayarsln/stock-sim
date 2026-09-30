import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { ZoneRect } from '@/guide/guide-zones';
import { FIRST_LESSON_ID, TOUR_STEPS } from './steps';
import { useTour } from './tour-store';
import { measureTourTarget } from './tour-target';

const DIM = 'rgba(0,0,0,0.5)';
const PAD = 6;
const HOLE_RADIUS = 12;
const GAP = 12;
const MAX_TRIES = 12;

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  return [
    `M${x + r},${y}`,
    `H${x + w - r}`,
    `A${r},${r} 0 0 1 ${x + w},${y + r}`,
    `V${y + h - r}`,
    `A${r},${r} 0 0 1 ${x + w - r},${y + h}`,
    `H${x + r}`,
    `A${r},${r} 0 0 1 ${x},${y + h - r}`,
    `V${y + r}`,
    `A${r},${r} 0 0 1 ${x + r},${y}`,
    'Z',
  ].join(' ');
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export function TourOverlay() {
  const theme = useTheme();
  const c = theme.colors;
  const { width: W, height: H } = useWindowDimensions();
  const active = useTour((s) => s.active);
  const index = useTour((s) => s.index);
  const [rect, setRect] = useState<ZoneRect | null>(null);

  useEffect(() => {
    setRect(null);
    if (!active) return;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      measureTourTarget(TOUR_STEPS[index].target).then((r) => {
        if (cancelled) return;
        if (r && r.width > 0 && r.height > 0) {
          setRect(r);
          return;
        }
        tries += 1;
        if (tries >= MAX_TRIES) {
          useTour.getState().next();
          return;
        }
        timer = setTimeout(attempt, 150);
      });
    };
    attempt();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [active, index]);

  if (!active) return null;

  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const { next, stop } = useTour.getState();

  function startLesson() {
    stop();
    router.push(`/(app)/lesson/${FIRST_LESSON_ID}`);
  }

  if (!rect) {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: DIM }]} onStartShouldSetResponder={() => true} />;
  }

  const hole = { x: rect.x - PAD, y: rect.y - PAD, w: rect.width + PAD * 2, h: rect.height + PAD * 2 };
  const radius = Math.min(HOLE_RADIUS, hole.h / 2, hole.w / 2);
  const bubbleWidth = Math.min(300, W - 32);
  const centerX = rect.x + rect.width / 2;
  const left = clamp(centerX - bubbleWidth / 2, 16, W - 16 - bubbleWidth);
  const below = rect.y + rect.height / 2 < H / 2;
  const arrowLeft = clamp(centerX - left - 6, 14, bubbleWidth - 26);
  const vertical = below ? { top: hole.y + hole.h + GAP } : { bottom: H - hole.y + GAP };

  return (
    <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true}>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Path
          d={`M0,0 H${W} V${H} H0 Z ${roundedRect(hole.x, hole.y, hole.w, hole.h, radius)}`}
          fill={DIM}
          fillRule="evenodd"
        />
      </Svg>

      <Animated.View
        key={index}
        entering={FadeIn.duration(180)}
        style={[styles.bubble, vertical, { left, width: bubbleWidth, backgroundColor: c.text }]}
      >
        <View style={[styles.arrow, below ? { top: -6 } : { bottom: -6 }, { left: arrowLeft, backgroundColor: c.text }]} />
        <AppText variant="body" style={{ color: c.bg, lineHeight: 22 }}>{step.body}</AppText>
        <View style={styles.footer}>
          <Pressable onPress={stop} hitSlop={8}>
            <AppText variant="caption" style={{ color: c.bg, opacity: 0.75, fontWeight: '500' }}>
              {last ? 'Tamam' : 'Atla'}
            </AppText>
          </Pressable>
          <View style={styles.footerRight}>
            <AppText variant="caption" tabular style={{ color: c.bg, opacity: 0.6 }}>
              {index + 1} / {TOUR_STEPS.length}
            </AppText>
            <Pressable style={[styles.btn, { backgroundColor: c.bg }]} onPress={last ? startLesson : next}>
              <AppText variant="bodyMedium" style={{ color: c.text }}>{last ? 'İlk derse başla' : 'İleri'}</AppText>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    borderRadius: 14,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  arrow: { position: 'absolute', width: 12, height: 12, transform: [{ rotate: '45deg' }] },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: { height: 36, paddingHorizontal: 14, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});

import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { Skeleton } from './skeleton';

const SHAPE = [0.62, 0.54, 0.58, 0.46, 0.5, 0.4, 0.44, 0.34, 0.38, 0.3, 0.35, 0.26];
const AXIS_GUTTER = 56;

function samplePath(width: number, height: number): { line: string; area: string } {
  const top = height * 0.12;
  const span = height * 0.76;
  const step = width / (SHAPE.length - 1);
  const points = SHAPE.map((v, i) => ({ x: i * step, y: top + v * span }));
  let line = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const midX = (prev.x + cur.x) / 2;
    line += ` C${midX},${prev.y} ${midX},${cur.y} ${cur.x},${cur.y}`;
  }
  const area = `${line} L${width},${height} L0,${height} Z`;
  return { line, area };
}

export function ChartSkeleton({ height = 220 }: { height?: number }) {
  const theme = useTheme();
  const c = theme.colors;
  const [width, setWidth] = useState(0);
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const plotWidth = Math.max(width - AXIS_GUTTER, 0);
  const path = plotWidth > 0 ? samplePath(plotWidth, height) : null;

  return (
    <View style={{ height }} onLayout={onLayout}>
      <View style={[styles.grid, { top: height / 3, borderColor: c.border }]} />
      <View style={[styles.grid, { top: (height * 2) / 3, borderColor: c.border }]} />

      {path ? (
        <Animated.View style={[StyleSheet.absoluteFill, pulse]} pointerEvents="none">
          <Svg width={plotWidth} height={height}>
            <Path d={path.area} fill={c.surface} />
            <Path d={path.line} stroke={c.border} strokeWidth={2} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      ) : null}

      <View style={styles.axis} pointerEvents="none">
        <Skeleton width={44} height={10} radius={4} color={c.border} />
        <Skeleton width={38} height={10} radius={4} color={c.border} />
        <Skeleton width={44} height={10} radius={4} color={c.border} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
  axis: { position: 'absolute', right: 0, top: 2, bottom: 2, justifyContent: 'space-between', alignItems: 'flex-end' },
});

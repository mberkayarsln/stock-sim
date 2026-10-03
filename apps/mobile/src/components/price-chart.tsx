import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { runOnJS, SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { CandlestickChart, LineChart, useCandlestickChart, useLineChart } from 'react-native-wagmi-charts';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { CandleView } from '@/api/types';
import { formatNumber } from '@/format/money';
import { useTranslation } from 'react-i18next';
import { scrubDateFormatter, ScrubDateMode } from '@/format/date';
import { useLanguage } from '@/i18n';
import { scrubHaptic } from '@/haptics';

export type ChartType = 'candle' | 'line';

const AXIS_GUTTER = 56;

interface PriceChartProps {
  candles: CandleView[];
  type: ChartType;
  dateMode: ScrubDateMode;
  height?: number;
}

type DateFormat = ReturnType<typeof scrubDateFormatter>;

function useScrubHaptics(index: SharedValue<number>) {
  useAnimatedReaction(
    () => index.value,
    (current, previous) => {
      if (current >= 0 && previous !== null && current !== previous) runOnJS(scrubHaptic)();
    },
  );
}

function LineScrubHaptics() {
  const { currentIndex } = useLineChart();
  useScrubHaptics(currentIndex);
  return null;
}

function CandleScrubDate({ format, width }: { format: DateFormat; width: number }) {
  const theme = useTheme();
  const { currentX, currentIndex } = useCandlestickChart();
  const labelWidth = useSharedValue(0);
  useScrubHaptics(currentIndex);

  const animated = useAnimatedStyle(() => {
    const left = Math.min(Math.max(currentX.value - labelWidth.value / 2, 0), Math.max(width - labelWidth.value, 0));
    return { opacity: currentIndex.value >= 0 ? 1 : 0, transform: [{ translateX: left }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e) => {
        labelWidth.value = e.nativeEvent.layout.width;
      }}
      style={[styles.scrubDate, { backgroundColor: theme.colors.surface }, animated]}
    >
      <CandlestickChart.DatetimeText format={format} style={[styles.dateText, { color: theme.colors.muted }]} />
    </Animated.View>
  );
}

export function PriceChart({ candles, type, dateMode, height = 220 }: PriceChartProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const language = useLanguage((s) => s.language);
  const [width, setWidth] = useState(0);
  const dateFormat = useMemo(() => scrubDateFormatter(dateMode, language), [dateMode, language]);

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  if (candles.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <AppText variant="caption" color="muted">
          {t('chart.noData')}
        </AppText>
      </View>
    );
  }

  const highs = candles.map((c) => Number(c.h));
  const lows = candles.map((c) => Number(c.l));
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const mid = (max + min) / 2;
  const plotWidth = Math.max(width - AXIS_GUTTER, 0);

  const firstClose = Number(candles[0].c);
  const lastClose = Number(candles[candles.length - 1].c);
  const lineColor =
    lastClose > firstClose
      ? theme.colors.up
      : lastClose < firstClose
        ? theme.colors.down
        : theme.colors.muted;

  const candleData = candles.map((c) => ({
    timestamp: Date.parse(c.t),
    open: Number(c.o),
    high: Number(c.h),
    low: Number(c.l),
    close: Number(c.c),
  }));
  const lineData = candles.map((c) => ({
    timestamp: Date.parse(c.t),
    value: Number(c.c),
  }));

  return (
    <View style={{ height }} onLayout={onLayout}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[styles.grid, { top: height / 2, borderColor: theme.colors.border }]} />
        <View style={styles.axis}>
          <AppText variant="micro" color="muted" tabular>
            {formatNumber(max)}
          </AppText>
          <AppText variant="micro" color="muted" tabular>
            {formatNumber(mid)}
          </AppText>
          <AppText variant="micro" color="muted" tabular>
            {formatNumber(min)}
          </AppText>
        </View>
      </View>

      {plotWidth > 0 ? (
        type === 'candle' ? (
          <CandlestickChart.Provider data={candleData}>
            <CandlestickChart height={height} width={plotWidth}>
              <CandlestickChart.Candles
                positiveColor={theme.colors.up}
                negativeColor={theme.colors.down}
              />
              <CandlestickChart.Crosshair color={theme.colors.muted}>
                <CandlestickChart.Tooltip textStyle={{ color: theme.colors.text }} />
              </CandlestickChart.Crosshair>
            </CandlestickChart>
            <CandleScrubDate format={dateFormat} width={plotWidth} />
          </CandlestickChart.Provider>
        ) : (
          <LineChart.Provider data={lineData} yRange={{ min, max }}>
            <LineChart height={height} width={plotWidth}>
              <LineChart.Path color={lineColor} width={2} />
              <LineChart.CursorCrosshair color={theme.colors.muted}>
                <LineChart.Tooltip style={styles.lineTooltip}>
                  <LineChart.PriceText style={{ color: theme.colors.text }} />
                  <LineChart.DatetimeText format={dateFormat} style={[styles.dateText, { color: theme.colors.muted }]} />
                </LineChart.Tooltip>
              </LineChart.CursorCrosshair>
            </LineChart>
            <LineScrubHaptics />
          </LineChart.Provider>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center' },
  grid: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  scrubDate: { position: 'absolute', top: 0, left: 0, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  dateText: { fontSize: 11, fontWeight: '500' },
  lineTooltip: { alignItems: 'center' },
  axis: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
});

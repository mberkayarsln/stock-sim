import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useMarketStatus } from '@/api/hooks';

const RING = 2 * Math.PI * 5.5;
const DONE_MS = 1500;

function secondsToNextMinute(now: number): number {
  return (60 - new Date(now).getSeconds()) % 60;
}

export function RefreshCountdown({ updatedAt }: { updatedAt: number }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const market = useMarketStatus();
  const [now, setNow] = useState(() => Date.now());
  const [doneUntil, setDoneUntil] = useState(0);
  const seen = useRef(updatedAt);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (updatedAt && seen.current && updatedAt !== seen.current) setDoneUntil(Date.now() + DONE_MS);
    seen.current = updatedAt;
  }, [updatedAt]);

  if (market.data && !market.data.open) {
    return (
      <View style={styles.row}>
        <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
          <Path d="M11.6 8.6A5 5 0 0 1 5.4 2.4A5 5 0 1 0 11.6 8.6Z" fill={c.muted} />
        </Svg>
        <AppText variant="caption" color="muted">{t('leaderboard.refreshClosed')}</AppText>
      </View>
    );
  }

  if (!market.data) return null;

  if (now < doneUntil) {
    return (
      <View style={styles.row}>
        <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
          <Circle cx={7} cy={7} r={7} fill={c.brand} />
          <Path d="M4.2 7.2L6.1 9L9.8 5.2" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <AppText variant="caption" style={{ color: c.brandText, fontWeight: '500' }}>{t('leaderboard.refreshed')}</AppText>
      </View>
    );
  }

  const remaining = secondsToNextMinute(now);
  return (
    <View style={styles.row}>
      <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
        <Circle cx={7} cy={7} r={5.5} stroke={c.border} strokeWidth={2} />
        <Circle
          cx={7}
          cy={7}
          r={5.5}
          stroke={c.brand}
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - remaining / 60)}
          transform="rotate(-90 7 7)"
        />
      </Svg>
      <AppText variant="caption" color="muted" tabular>
        {t('leaderboard.refreshIn')}{' '}
        <AppText variant="caption" tabular style={{ color: c.text, fontWeight: '500' }}>{`0:${String(remaining).padStart(2, '0')}`}</AppText>
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 24 },
});

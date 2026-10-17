import { useEffect, useRef } from 'react';
import { ActivityIndicator, Alert, Animated, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';
import { useToast } from '@/components/toast';
import { useOrders, usePositions, useResetPortfolio } from '@/api/hooks';
import { proFeatureOf } from '@/pro/pro-error';
import { useProGate } from '@/pro/pro-gate';

export default function ResetPortfolioScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const positions = usePositions();
  const orders = useOrders();
  const reset = useResetPortfolio();
  const openProGate = useProGate((s) => s.open);
  const slide = useRef(new Animated.Value(1)).current;
  const positionCount = (positions.data ?? []).filter((p) => Number(p.quantity) > 0).length;
  const orderCount = (orders.data ?? []).length;

  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  }, [slide]);

  const run = () => {
    reset.mutate(undefined, {
      onSuccess: () => {
        router.dismissAll();
        router.navigate('/(app)/(tabs)/home');
        toast.show(t('pro.reset.done'));
      },
      onError: (error) => {
        const feature = proFeatureOf(error);
        if (feature) {
          router.back();
          openProGate(feature);
        } else {
          toast.show(t('pro.reset.failed'));
        }
      },
    });
  };

  const confirm = () => {
    Alert.alert(t('pro.reset.confirmTitle'), t('pro.reset.confirmBody', { positions: positionCount, orders: orderCount }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('pro.reset.action'), style: 'destructive', onPress: run },
    ]);
  };

  const check = (color: string, d: string) => (
    <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
  const CROSS = 'M5.5 5.5l9 9M14.5 5.5l-9 9';
  const TICK = 'M4.5 10.5l3.5 3.5 7.5-8';
  const CASH = 'M15.5 10A5.5 5.5 0 1 1 10 4.5h3M11 2.5l2 2-2 2';

  const removed = [
    t('pro.reset.positions', { count: positionCount }),
    t('pro.reset.orders', { count: orderCount }),
    t('pro.reset.leaderboard'),
  ];
  const kept = [t('pro.reset.keepLessons'), t('pro.reset.keepWatchlist'), t('pro.reset.keepProfile')];

  return (
    <View style={styles.fill}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={() => router.back()} disabled={reset.isPending} />
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) + 12 },
          { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 640] }) }] },
        ]}
      >
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
        </View>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Illustration name="pro-reset" style={{ width: 56 }} />
          <AppText variant="section" style={{ marginTop: 4 }}>{t('pro.reset.title')}</AppText>
          <AppText variant="body" color="muted" style={{ textAlign: 'center', lineHeight: 22 }}>{t('pro.reset.body')}</AppText>
        </View>
        <View style={[styles.box, { backgroundColor: c.surface, marginTop: 20 }]}>
          <AppText variant="caption" color="muted" style={styles.boxTitle}>{t('pro.reset.removed')}</AppText>
          {removed.map((line) => (
            <View key={line} style={styles.item}>
              {check(c.down, CROSS)}
              <AppText variant="body" style={{ flex: 1, lineHeight: 20 }}>{line}</AppText>
            </View>
          ))}
          <View style={styles.item}>
            {check(c.muted, CASH)}
            <AppText variant="body" style={{ flex: 1, lineHeight: 20 }}>{t('pro.reset.cash')}</AppText>
          </View>
        </View>
        <View style={[styles.box, { backgroundColor: c.surface, marginTop: 8 }]}>
          <AppText variant="caption" color="muted" style={styles.boxTitle}>{t('pro.reset.kept')}</AppText>
          {kept.map((line) => (
            <View key={line} style={styles.item}>
              {check(c.brandText, TICK)}
              <AppText variant="body" style={{ flex: 1 }}>{line}</AppText>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 20, gap: 4 }}>
          <Pressable style={[styles.danger, { backgroundColor: c.down }]} onPress={confirm} disabled={reset.isPending}>
            {reset.isPending ? <ActivityIndicator color="#FFFFFF" /> : <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('pro.reset.action')}</AppText>}
          </Pressable>
          <Pressable style={styles.cancel} onPress={() => router.back()} disabled={reset.isPending}>
            <AppText variant="bodyMedium" color="brandText">{t('common.cancel')}</AppText>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16 },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  box: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, gap: 2 },
  boxTitle: { fontWeight: '600', paddingBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 },
  danger: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancel: { height: 44, alignItems: 'center', justifyContent: 'center' },
});

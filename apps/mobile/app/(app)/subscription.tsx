import { useCallback } from 'react';
import { AppState, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { Skeleton } from '@/components/skeleton';
import { useToast } from '@/components/toast';
import { useEntitlements } from '@/api/hooks';
import { proDate } from '@/pro/pro-dates';
import { loadPlans, manageSubscription, purchasesAvailable, refreshPro, restore, savingsPct } from '@/pro/purchases';

const MANAGE_URL = 'https://apps.apple.com/account/subscriptions';
const LIMITS = ['options', 'ai', 'alerts', 'lessons', 'reset'] as const;
const TAG_INK = '#0D1421';
const RECHECK_DELAYS = [0, 3000, 3000, 4000, 5000, 5000, 10000, 15000, 15000];

export default function SubscriptionScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const entitlements = useEntitlements();
  const pro = entitlements.data?.pro;
  const active = !!pro?.active;
  const state = !active ? 'free' : pro?.trial ? (pro.willRenew ? 'trial' : 'trialCanceled') : pro?.willRenew ? 'active' : 'canceled';
  const stopped = state === 'canceled' || state === 'trialCanceled';
  const date = proDate(pro?.expiresAt ?? null, true);
  const offers = useQuery({ queryKey: ['pro', 'plans'], queryFn: loadPlans, enabled: active && purchasesAvailable(), staleTime: 10 * 60_000 });
  const offerOf = (id: 'monthly' | 'yearly') => offers.data?.find((o) => o.id === id);
  const yearly = offerOf('yearly');
  const save = savingsPct(offers.data ?? []);
  const toYearly = active && pro?.plan === 'monthly' && !stopped;

  const plan = pro?.plan === 'monthly' || pro?.plan === 'yearly' ? pro.plan : null;
  const planTitle = !active ? t('pro.sub.free') : plan ? t(`pro.sub.planTitle.${plan}`) : 'Stock Sim Pro';
  const planLine = () => {
    const own = plan ? offerOf(plan) : undefined;
    if (state === 'active' && plan && own) return `${own.price}${t(plan === 'yearly' ? 'pro.perYear' : 'pro.perMonth')}`;
    return t(`pro.sub.${state}Plan`);
  };

  useFocusEffect(
    useCallback(() => {
      refreshPro().catch(() => undefined);
      const sub = AppState.addEventListener('change', (next) => {
        if (next === 'active') refreshPro().catch(() => undefined);
      });
      return () => sub.remove();
    }, []),
  );

  const openManage = async () => {
    const renewedBefore = !!pro?.willRenew;
    const shown = await manageSubscription().catch(() => false);
    if (!shown) {
      Linking.openURL(MANAGE_URL);
      return;
    }
    for (const wait of RECHECK_DELAYS) {
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      const status = await refreshPro().catch(() => null);
      if (!status) continue;
      if (renewedBefore && status.active && !status.willRenew) {
        toast.show(t('pro.sub.canceledToast', { date: proDate(status.expiresAt, !status.trial) }));
        return;
      }
      if (status.willRenew !== renewedBefore || !status.active) return;
    }
  };

  const restorePurchases = async () => {
    if (!purchasesAvailable()) {
      toast.show(t('pro.comingSoon'));
      return;
    }
    try {
      toast.show(t(await restore() ? 'pro.restoreDone' : 'pro.restoreNone'));
    } catch {
      toast.show(t('pro.restoreFailed'));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityLabel={t('common.back')}>
          <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12.5 4l-6 6 6 6" />
          </Svg>
        </Pressable>
        <AppText variant="emphasis">{t('pro.sub.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      {entitlements.isLoading ? (
        <View style={{ padding: 16, gap: 12 }}>
          <Skeleton height={120} radius={16} />
          <Skeleton height={200} radius={16} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <View style={[styles.planCard, { backgroundColor: c.surface }]}>
            <View style={styles.planHead}>
              <Illustration name="pro-badge" style={{ width: 44 }} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <AppText variant="caption" color="muted">{t('pro.sub.current')}</AppText>
                <AppText variant="section">{planTitle}</AppText>
              </View>
            </View>
            <AppText variant="body" color="muted" tabular>{planLine()}</AppText>
            {active ? (
              <View style={[styles.status, { borderTopColor: c.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.dot, { backgroundColor: stopped ? c.muted : c.brand }]} />
                  <AppText variant="body" style={{ fontWeight: '600', flexShrink: 1 }}>{t(`pro.sub.${state}Main`, { date })}</AppText>
                </View>
                {state === 'active' ? null : (
                  <AppText variant="caption" color="muted" style={{ paddingLeft: 16, lineHeight: 18 }}>{t(`pro.sub.${state}Sub`, { date })}</AppText>
                )}
              </View>
            ) : null}
          </View>

          <AppText variant="caption" color="muted" style={styles.groupTitle}>{active ? t('pro.sub.included') : t('pro.sub.onFree')}</AppText>
          <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
            {LIMITS.map((key) => (
              <View key={key} style={[styles.row, { borderBottomColor: c.border }]}>
                {active ? (
                  <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M4.5 10.5l3.5 3.5 7.5-8" />
                  </Svg>
                ) : null}
                <AppText variant="body" style={{ flex: 1 }}>{t(active ? `pro.perks.${key}Title` : `pro.sub.limit.${key}`)}</AppText>
                {active ? null : <AppText variant="body" color="muted">{t(`pro.sub.limitValue.${key}`)}</AppText>}
              </View>
            ))}
          </View>

          {active ? null : (
            <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
              <PrimaryButton label={t('pro.explore')} onPress={() => router.push('/(app)/pro')} />
            </View>
          )}

          <View style={{ marginTop: 24, borderTopWidth: 1, borderTopColor: c.border }}>
            {toYearly ? (
              <Pressable style={[styles.linkRow, { borderBottomColor: c.border }]} onPress={openManage}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AppText variant="body" color="brandText" style={{ fontWeight: '500' }}>{t('pro.sub.toYearly')}</AppText>
                    {save !== null ? (
                      <View style={styles.saveTag}>
                        <AppText style={styles.saveText}>{t('pro.saveValue', { pct: save })}</AppText>
                      </View>
                    ) : null}
                  </View>
                  {yearly?.monthlyPrice ? (
                    <AppText variant="caption" color="muted" tabular>{t('pro.sub.toYearlySub', { price: yearly.price, monthly: yearly.monthlyPrice })}</AppText>
                  ) : null}
                </View>
                <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M7 4l6 6-6 6" />
                </Svg>
              </Pressable>
            ) : null}
            {active ? (
              <Pressable style={[styles.linkRow, { borderBottomColor: c.border }]} onPress={openManage}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="body" color="brandText" style={{ fontWeight: '500' }}>{t('pro.sub.manage')}</AppText>
                  <AppText variant="caption" color="muted">{t('pro.sub.manageHint')}</AppText>
                </View>
                <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M7 4l6 6-6 6" />
                </Svg>
              </Pressable>
            ) : null}
            <Pressable style={[styles.linkRow, { borderBottomColor: c.border }]} onPress={restorePurchases}>
              <AppText variant="body" color="brandText" style={{ fontWeight: '500' }}>{t('pro.restore')}</AppText>
            </Pressable>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  planCard: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 16, gap: 12 },
  planHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  status: { paddingTop: 12, borderTopWidth: 1, gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  groupTitle: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 16, borderBottomWidth: 1 },
  saveTag: { height: 20, paddingHorizontal: 6, borderRadius: 6, backgroundColor: '#00C4A7', justifyContent: 'center' },
  saveText: { fontSize: 11, fontWeight: '700', color: TAG_INK },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
});

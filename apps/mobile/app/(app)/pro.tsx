import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { useToast } from '@/components/toast';
import { useProfile } from '@/api/hooks';
import { useQuery } from '@tanstack/react-query';
import { buy, loadPlans, PlanOffer, purchasesAvailable, restore } from '@/pro/purchases';

type Plan = 'yearly' | 'monthly';

function savingsPct(plans: PlanOffer[]): number | null {
  const yearly = plans.find((p) => p.id === 'yearly')?.pkg.product.price;
  const monthly = plans.find((p) => p.id === 'monthly')?.pkg.product.price;
  if (!yearly || !monthly) return null;
  const pct = Math.round((1 - yearly / (monthly * 12)) * 100);
  return pct > 0 ? pct : null;
}

const PERKS = [
  { art: 'pro-perk-options', key: 'options' },
  { art: 'insight-ai', key: 'ai' },
  { art: 'pro-perk-alerts', key: 'alerts' },
  { art: 'pro-perk-lessons', key: 'lessons' },
  { art: 'pro-perk-reset', key: 'reset' },
] as const;

const HERO_INK = '#0D1421';

export default function ProScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const profile = useProfile();
  const [plan, setPlan] = useState<Plan>('yearly');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [failed, setFailed] = useState(false);
  const available = purchasesAvailable();
  const offers = useQuery({ queryKey: ['pro', 'plans'], queryFn: loadPlans, enabled: available, staleTime: 10 * 60_000 });
  const live = offers.data ?? [];
  const offerOf = (id: Plan) => live.find((o) => o.id === id);
  const selected = offerOf(plan);
  const save = savingsPct(live);
  const trial = selected ? selected.trial : true;

  const start = async () => {
    if (profile.data?.guest) {
      router.push('/(app)/pro-account');
      return;
    }
    if (!selected) {
      toast.show(t('pro.comingSoon'));
      return;
    }
    setFailed(false);
    setBusy('buy');
    try {
      if ((await buy(selected)) === 'done') router.replace('/(app)/pro-welcome');
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  const restorePurchases = async () => {
    if (!available) {
      toast.show(t('pro.comingSoon'));
      return;
    }
    setBusy('restore');
    try {
      if (await restore()) router.replace('/(app)/pro-welcome');
      else toast.show(t('pro.restoreNone'));
    } catch {
      toast.show(t('pro.restoreFailed'));
    } finally {
      setBusy(null);
    }
  };

  const yearlyOffer = offerOf('yearly');
  const monthlyOffer = offerOf('monthly');
  const plans: { id: Plan; title: string; sub: string; price: string; per: string; tag: boolean }[] = [
    {
      id: 'yearly',
      title: t('pro.yearly'),
      sub: t('pro.yearlySub', { monthly: yearlyOffer?.monthlyPrice ?? t('pro.priceMonthly') }),
      price: yearlyOffer?.price ?? t('pro.priceYearly'),
      per: t('pro.perYear'),
      tag: !yearlyOffer || save !== null,
    },
    { id: 'monthly', title: t('pro.monthly'), sub: t('pro.monthlySub'), price: monthlyOffer?.price ?? t('pro.priceMonthly'), per: t('pro.perMonth'), tag: false },
  ];
  const price = plans.find((p) => p.id === plan)!.price;
  const dim = busy !== null ? 0.4 : 1;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.close} accessibilityLabel={t('common.close')}>
          <View style={[styles.closeCircle, { backgroundColor: c.surface }]}>
            <Svg width={14} height={14} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={2.2} strokeLinecap="round">
              <Path d="M5 5l10 10M15 5L5 15" />
            </Svg>
          </View>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.hero}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <AppText style={styles.heroEyebrow}>Stock Sim Pro</AppText>
            <AppText style={styles.heroTitle}>{t('pro.heroTitle')}</AppText>
          </View>
          <Illustration name="pro-hero-plain" style={{ width: 80 }} />
        </View>

        <View style={styles.perks}>
          {PERKS.map((perk) => (
            <View key={perk.key} style={styles.perk}>
              <Illustration name={perk.art} style={{ width: 36 }} />
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <AppText variant="body" style={{ fontWeight: '600' }}>{t(`pro.perks.${perk.key}Title`)}</AppText>
                <AppText variant="caption" color="muted">{t(`pro.perks.${perk.key}Sub`)}</AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.plans}>
          {plans.map((p) => {
            const chosen = p.id === plan;
            return (
              <Pressable
                key={p.id}
                onPress={() => setPlan(p.id)}
                disabled={busy !== null}
                style={[styles.plan, { opacity: dim, borderColor: chosen ? c.brand : c.border, backgroundColor: chosen ? c.brandSubtle : 'transparent' }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: chosen }}
              >
                <View style={[styles.radio, { borderColor: chosen ? c.brand : c.border }]}>
                  {chosen ? <View style={[styles.radioDot, { backgroundColor: c.brand }]} /> : null}
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AppText variant="emphasis">{p.title}</AppText>
                    {p.tag ? (
                      <View style={styles.saveTag}>
                        <AppText style={styles.saveText}>{save !== null ? t('pro.saveValue', { pct: save }) : t('pro.save')}</AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="caption" color="muted" tabular>{p.sub}</AppText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 1 }}>
                  <AppText variant="emphasis" tabular>{p.price}</AppText>
                  <AppText variant="caption" color="muted">{p.per}</AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

      </ScrollView>

      <View style={[styles.footer, { borderTopColor: c.border, backgroundColor: c.bg, paddingBottom: insets.bottom + 12 }]}>
        {failed ? (
          <View style={[styles.error, { backgroundColor: c.downSubtle }]}>
            <View style={[styles.errorDot, { backgroundColor: c.down }]}>
              <AppText style={styles.errorMark}>!</AppText>
            </View>
            <AppText variant="caption" style={{ flex: 1, fontWeight: '500', lineHeight: 18 }}>{t('pro.purchaseFailed')}</AppText>
          </View>
        ) : null}
        <PrimaryButton label={trial ? t('pro.startTrial') : t('pro.subscribe')} onPress={start} loading={busy === 'buy'} disabled={busy !== null} />
        <AppText variant="caption" color="muted" style={{ textAlign: 'center', lineHeight: 18 }}>
          {t(`pro.${trial ? 'fine' : 'fineNoTrial'}${plan === 'yearly' ? 'Yearly' : 'Monthly'}`, { price })}
        </AppText>
        <View style={[styles.links, { opacity: dim }]}>
          <Pressable onPress={restorePurchases} hitSlop={6} disabled={busy !== null}>
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>{t('pro.restore')}</AppText>
          </Pressable>
          <Pressable onPress={() => router.push('/legal?tab=terms')} hitSlop={6}>
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>{t('pro.terms')}</AppText>
          </Pressable>
          <Pressable onPress={() => router.push('/legal?tab=privacy')} hitSlop={6}>
            <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }}>{t('pro.privacy')}</AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  hero: { marginHorizontal: 16, borderRadius: 20, backgroundColor: '#00C4A7', paddingVertical: 14, paddingLeft: 20, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroEyebrow: { fontSize: 13, fontWeight: '600', color: HERO_INK },
  heroTitle: { fontSize: 22, lineHeight: 28, fontWeight: '600', color: HERO_INK, letterSpacing: -0.2 },
  perks: { paddingHorizontal: 16, paddingTop: 14 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingVertical: 4 },
  plans: { paddingHorizontal: 16, paddingTop: 16, gap: 8 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  saveTag: { height: 20, paddingHorizontal: 6, borderRadius: 6, backgroundColor: '#00C4A7', justifyContent: 'center' },
  saveText: { fontSize: 11, fontWeight: '700', color: HERO_INK },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, gap: 10 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12 },
  errorDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  errorMark: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', lineHeight: 15 },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
});

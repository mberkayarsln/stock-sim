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

type Plan = 'yearly' | 'monthly';

const PERKS = [
  { art: 'pro-perk-options', key: 'options' },
  { art: 'pro-perk-ai', key: 'ai' },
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

  const start = () => {
    if (profile.data?.guest) {
      router.push('/(app)/pro-account');
      return;
    }
    toast.show(t('pro.comingSoon'));
  };

  const plans: { id: Plan; title: string; sub: string; price: string; per: string; tag: boolean }[] = [
    { id: 'yearly', title: t('pro.yearly'), sub: t('pro.yearlySub', { monthly: t('pro.priceMonthly') }), price: t('pro.priceYearly'), per: t('pro.perYear'), tag: true },
    { id: 'monthly', title: t('pro.monthly'), sub: t('pro.monthlySub'), price: t('pro.priceMonthly'), per: t('pro.perMonth'), tag: false },
  ];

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
            const selected = p.id === plan;
            return (
              <Pressable
                key={p.id}
                onPress={() => setPlan(p.id)}
                style={[styles.plan, { borderColor: selected ? c.brand : c.border, backgroundColor: selected ? c.brandSubtle : 'transparent' }]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <View style={[styles.radio, { borderColor: selected ? c.brand : c.border }]}>
                  {selected ? <View style={[styles.radioDot, { backgroundColor: c.brand }]} /> : null}
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AppText variant="emphasis">{p.title}</AppText>
                    {p.tag ? (
                      <View style={styles.saveTag}>
                        <AppText style={styles.saveText}>{t('pro.save')}</AppText>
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

        <AppText variant="caption" color="muted" style={styles.renewal}>{t('pro.renewal')}</AppText>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: c.border, backgroundColor: c.bg, paddingBottom: insets.bottom + 12 }]}>
        <PrimaryButton label={t('pro.startTrial')} onPress={start} />
        <AppText variant="caption" color="muted" style={{ textAlign: 'center', lineHeight: 18 }}>
          {t(plan === 'yearly' ? 'pro.fineYearly' : 'pro.fineMonthly', { price: plan === 'yearly' ? t('pro.priceYearly') : t('pro.priceMonthly') })}
        </AppText>
        <View style={styles.links}>
          <Pressable onPress={() => toast.show(t('pro.comingSoon'))} hitSlop={6}>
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
  renewal: { paddingHorizontal: 16, paddingTop: 16, lineHeight: 18 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, gap: 10 },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
});

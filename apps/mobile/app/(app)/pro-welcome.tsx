import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { useEntitlements } from '@/api/hooks';
import { ProBadge } from '@/pro/pro-badge';
import { proDate } from '@/pro/pro-dates';

const PERKS = [
  { art: 'pro-perk-options', key: 'options' },
  { art: 'insight-ai', key: 'ai' },
  { art: 'pro-perk-alerts', key: 'alerts' },
  { art: 'pro-perk-lessons', key: 'lessons' },
  { art: 'pro-perk-reset', key: 'reset' },
] as const;

export default function ProWelcomeScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pro = useEntitlements().data?.pro;
  const date = proDate(pro?.expiresAt ?? null, !pro?.trial);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <Illustration name="pro-welcome-plain" style={{ width: 136 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ gap: 8 }}>
          <ProBadge size="M" style={{ alignSelf: 'flex-start' }} />
          <AppText style={styles.title}>{t('pro.welcome.title')}</AppText>
          <AppText variant="body" color="muted" style={{ lineHeight: 22 }}>
            {pro?.trial ? t('pro.welcome.trial', { date }) : t('pro.welcome.active', { date })}
          </AppText>
        </View>
        <View>
          <AppText variant="caption" color="muted" style={{ fontWeight: '500', paddingBottom: 4 }}>{t('pro.welcome.unlocked')}</AppText>
          {PERKS.map((perk) => (
            <View key={perk.key} style={styles.perk}>
              <Illustration name={perk.art} style={{ width: 32 }} />
              <AppText variant="body">{t(`pro.perks.${perk.key}Title`)}</AppText>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 16 }}>
        <PrimaryButton label={t('pro.welcome.start')} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#00C4A7', alignItems: 'center', paddingBottom: 28 },
  content: { paddingHorizontal: 16, paddingTop: 24, gap: 20 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.3 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
});

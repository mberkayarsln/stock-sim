import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { localeTag } from '@/i18n';
import { useTranslation } from 'react-i18next';

const UPDATED = new Date(2026, 8, 1);
const LEGAL_EMAIL = 'support@stockmarketsimulator.app';

const SECTION_COUNT = 4;

type Tab = 'terms' | 'privacy';

export default function LegalScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'privacy' ? 'privacy' : 'terms');
  const { t } = useTranslation();
  const prefix = tab === 'terms' ? 'terms' : 'privacy';
  const sections = Array.from({ length: SECTION_COUNT }, (_, i) => ({
    title: t(`legal.${prefix}Title${i + 1}` as never),
    body: t(`legal.${prefix}Body${i + 1}` as never, { email: LEGAL_EMAIL }),
  }));
  const updated = UPDATED.toLocaleDateString(localeTag(), { month: 'long', year: 'numeric' });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('legal.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={[styles.tabs, { backgroundColor: c.surface }]}>
          {([['terms', t('legal.terms')], ['privacy', t('legal.privacy')]] as const).map(([value, label]) => {
            const selected = value === tab;
            return (
              <Pressable key={value} onPress={() => setTab(value)} style={[styles.tab, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}>
                <AppText variant="caption" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>{label}</AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 20, gap: 24 }}>
        <View style={{ gap: 12 }}>
          <AppText variant="caption" color="muted">{t('legal.updated', { date: updated })}</AppText>
          <View style={[styles.notice, { backgroundColor: c.brandSubtle }]}>
            <AppText variant="body" style={{ lineHeight: 21 }}>{t('legal.notice')}</AppText>
          </View>
        </View>

        {sections.map((s, i) => (
          <View key={s.title} style={{ gap: 6 }}>
            <AppText variant="emphasis">{i + 1}. {s.title}</AppText>
            <AppText variant="body" color="muted" style={{ lineHeight: 23 }}>{s.body}</AppText>
          </View>
        ))}

        <Pressable onPress={() => Linking.openURL(`mailto:${LEGAL_EMAIL}`)}>
          <AppText variant="body" color="muted">
            {t('legal.questions')}<AppText color="brandText" style={{ fontWeight: '500' }}>{LEGAL_EMAIL}</AppText>
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  tabs: { flexDirection: 'row', height: 40, borderRadius: 12, padding: 3, gap: 2 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  notice: { padding: 14, borderRadius: 12 },
});

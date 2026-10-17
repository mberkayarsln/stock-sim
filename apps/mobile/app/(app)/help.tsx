import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { COMMISSION_RATE } from '@/api/config';
import { formatNumber, pct } from '@/format/money';
import { currentLanguage } from '@/i18n';
import { useTranslation } from 'react-i18next';

const SUPPORT_EMAIL = 'support@stockmarketsimulator.app';

const FAQ_COUNT = 4;

export default function HelpScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const { t } = useTranslation();

  const rate = pct(formatNumber(COMMISSION_RATE * 100));
  const all = Array.from({ length: FAQ_COUNT }, (_, i) => ({
    q: t(`help.q${i + 1}` as never),
    a: t(`help.a${i + 1}` as never, { rate }),
  }));
  const contact = [
    { title: t('help.emailTitle'), sub: t('help.emailSub', { email: SUPPORT_EMAIL }), url: `mailto:${SUPPORT_EMAIL}` },
    { title: t('help.bugTitle'), sub: t('help.bugSub'), url: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('help.bugSubject'))}` },
    { title: t('help.ideaTitle'), sub: t('help.ideaSub'), url: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('help.ideaSubject'))}` },
  ];

  const lang = currentLanguage();
  const q = query.trim().toLocaleLowerCase(lang);
  const faq = q ? all.filter((f) => f.q.toLocaleLowerCase(lang).includes(q) || f.a.toLocaleLowerCase(lang).includes(q)) : all;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('help.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <View style={[styles.search, { backgroundColor: c.surface }]}>
            <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={1.8}>
              <Circle cx={9} cy={9} r={6} />
              <Line x1={13.5} y1={13.5} x2={17} y2={17} />
            </Svg>
            <TextInput value={query} onChangeText={setQuery} placeholder={t('help.search')} placeholderTextColor={c.muted}
              style={[styles.input, { color: c.text }]} />
          </View>
        </View>

        <AppText variant="caption" color="muted" style={styles.groupHead}>{t('help.faq')}</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {faq.length > 0 ? faq.map((f, i) => {
            const isOpen = open === i;
            return (
              <View key={f.q} style={{ borderBottomWidth: 1, borderBottomColor: c.border }}>
                <Pressable style={styles.faqRow} onPress={() => setOpen(isOpen ? null : i)}>
                  <AppText variant="body" style={{ flex: 1 }}>{f.q}</AppText>
                  <AppText style={{ color: c.muted, fontSize: 14 }}>{isOpen ? '▲' : '▼'}</AppText>
                </Pressable>
                {isOpen ? <AppText variant="body" color="muted" style={styles.faqAnswer}>{f.a}</AppText> : null}
              </View>
            );
          }) : (
            <View style={{ alignItems: 'center', gap: 4, padding: 16, borderBottomWidth: 1, borderBottomColor: c.border }}>
              <Illustration name="empty-search" style={{ width: 88 }} />
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('help.noResults')}</AppText>
            </View>
          )}
        </View>

        <AppText variant="caption" color="muted" style={styles.groupHead}>{t('help.contact')}</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {contact.map((item) => (
            <Pressable key={item.title} style={[styles.contactRow, { borderBottomColor: c.border }]} onPress={() => Linking.openURL(item.url)}>
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <AppText variant="body">{item.title}</AppText>
                <AppText variant="caption" color="muted" numberOfLines={1}>{item.sub}</AppText>
              </View>
              <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.muted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M7 4l6 6-6 6" />
              </Svg>
            </Pressable>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 15 },
  groupHead: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8, fontWeight: '500' },
  faqRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12 },
  faqAnswer: { paddingHorizontal: 16, paddingBottom: 16, lineHeight: 22 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderBottomWidth: 1 },
});

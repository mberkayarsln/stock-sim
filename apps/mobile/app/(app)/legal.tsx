import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

const UPDATED = 'Eylül 2026';
const LEGAL_EMAIL = 'hukuk@borsasim.app';

const TERMS = [
  { title: 'Simülasyon', body: 'Borsa Sim bir eğitim ve simülasyon aracıdır. Gerçek para, gerçek hisse alım-satımı veya yatırım hizmeti sunmaz.' },
  { title: 'Hesap', body: 'Hesabındaki bakiye ve pozisyonlar sanaldır; gerçek bir değeri yoktur ve nakde çevrilemez.' },
  { title: 'Sorumluluk', body: 'Uygulamadaki veriler bilgilendirme amaçlıdır, yatırım tavsiyesi değildir. Gerçek yatırım kararlarından kullanıcı sorumludur.' },
  { title: 'Kullanım', body: 'Hesabı kötüye kullanmak, otomatik erişim sağlamak veya sistemi manipüle etmek yasaktır.' },
];

const PRIVACY = [
  { title: 'Toplanan veriler', body: 'E-posta adresin ve giriş bilgilerin, kimlik doğrulaması için güvenli şekilde (Supabase) saklanır.' },
  { title: 'Kullanım', body: 'Verilerin yalnızca hesabını yönetmek ve uygulamayı sunmak için işlenir; üçüncü taraflara satılmaz.' },
  { title: 'Piyasa verisi', body: 'Fiyat verisi Alpaca üzerinden alınır. Kişisel verin bu sağlayıcıyla paylaşılmaz.' },
  { title: 'Haklarım', body: `Verilerinin silinmesini veya düzeltilmesini talep edebilirsin: ${LEGAL_EMAIL}` },
];

type Tab = 'terms' | 'privacy';

export default function LegalScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('terms');
  const sections = tab === 'terms' ? TERMS : PRIVACY;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>Yasal</AppText>
        <View style={{ width: 44 }} />
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={[styles.tabs, { backgroundColor: c.surface }]}>
          {([['terms', 'Kullanım koşulları'], ['privacy', 'Gizlilik & KVKK']] as const).map(([value, label]) => {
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
          <AppText variant="caption" color="muted">Son güncelleme: {UPDATED}</AppText>
          <View style={[styles.notice, { backgroundColor: c.brandSubtle }]}>
            <AppText variant="body" style={{ lineHeight: 21 }}>Borsa Sim bir simülasyondur. Gerçek para veya gerçek hisse işlemi yoktur.</AppText>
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
            Soruların için <AppText color="brandText" style={{ fontWeight: '500' }}>{LEGAL_EMAIL}</AppText>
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

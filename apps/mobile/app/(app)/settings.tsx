import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemeControl } from '@/theme/theme-provider';
import { useSettings } from '@/store/settings';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useAuth } from '@/auth/auth-provider';
import { useTour } from '@/tour/tour-store';
import { resetTo } from '@/navigation';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={[styles.switch, { backgroundColor: on ? theme.colors.brand : theme.colors.border }]}
    >
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

function Segment<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: theme.colors.surface }]}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segBtn, sel ? [{ backgroundColor: theme.colors.raised }, theme.segmentShadow] : null]}
          >
            <AppText variant="caption" tabular style={{ fontWeight: '500', color: sel ? theme.colors.text : theme.colors.muted }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { override, setOverride } = useThemeControl();
  const changeDisplay = useSettings((s) => s.changeDisplay);
  const setChangeDisplay = useSettings((s) => s.setChangeDisplay);

  const { session } = useAuth();

  function replayTour() {
    const userId = session?.user.id;
    if (!userId) return;
    resetTo('/(app)/(tabs)/home');
    setTimeout(() => useTour.getState().start(userId), 500);
  }

  const [notifFill, setNotifFill] = useState(true);
  const [notifPrice, setNotifPrice] = useState(false);
  const themeValue = override ?? 'system';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>Ayarlar</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 24 }}>
        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>Görünüm</AppText>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <AppText variant="body">Tema</AppText>
            <View style={{ width: 200 }}>
              <Segment
                value={themeValue}
                onChange={(v) => setOverride(v === 'system' ? null : v)}
                options={[
                  { label: 'Açık', value: 'light' },
                  { label: 'Koyu', value: 'dark' },
                  { label: 'Sistem', value: 'system' },
                ]}
              />
            </View>
          </View>
          <View style={styles.row}>
            <View>
              <AppText variant="body">Değişim gösterimi</AppText>
              <AppText variant="caption" color="muted">Listelerde</AppText>
            </View>
            <View style={{ width: 200 }}>
              <Segment
                value={changeDisplay}
                onChange={setChangeDisplay}
                options={[
                  { label: 'Yüzde', value: 'percent' },
                  { label: 'Tutar', value: 'amount' },
                ]}
              />
            </View>
          </View>
        </View>

        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>Bildirimler</AppText>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <View>
              <AppText variant="body">Emir gerçekleşti</AppText>
              <AppText variant="caption" color="muted">Fill olunca bildir</AppText>
            </View>
            <Toggle on={notifFill} onToggle={() => setNotifFill((v) => !v)} />
          </View>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <View>
              <AppText variant="body">Fiyat uyarısı</AppText>
              <AppText variant="caption" color="muted">Takiptekiler için</AppText>
            </View>
            <Toggle on={notifPrice} onToggle={() => setNotifPrice((v) => !v)} />
          </View>
        </View>

        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>Diğer</AppText>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={replayTour}>
            <AppText variant="body">Uygulama tanıtımını göster</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={() => router.push('/(app)/help')}>
            <AppText variant="body">Yardım ve destek</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={() => router.push('/(app)/legal')}>
            <AppText variant="body">Gizlilik ve kullanım koşulları</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
          <View style={styles.link}>
            <AppText variant="body">Sürüm</AppText>
            <AppText variant="body" color="muted" tabular>1.0.0</AppText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  secLabel: { fontWeight: '500', paddingBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
  },
  seg: { height: 40, flexDirection: 'row', borderRadius: 12, padding: 3, gap: 2 },
  segBtn: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});

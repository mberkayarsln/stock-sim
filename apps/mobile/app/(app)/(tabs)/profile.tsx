import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConfig, usePortfolio } from '@/api/hooks';
import { useAuth } from '@/auth/auth-provider';
import { useTheme, useThemeControl } from '@/theme/theme-provider';
import { useSettings } from '@/store/settings';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { formatMoney } from '@/format/money';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={[
        styles.switch,
        { backgroundColor: on ? theme.colors.brand : theme.colors.border },
      ]}
    >
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

function Segment<T extends string>({
  options,
  value,
  onChange,
  width,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
  width: number;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.seg, { width, backgroundColor: theme.colors.surface }]}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[
              styles.segBtn,
              sel
                ? [{ backgroundColor: theme.colors.raised }, theme.segmentShadow]
                : null,
            ]}
          >
            <AppText
              variant="bodyMedium"
              style={{ color: sel ? theme.colors.text : theme.colors.muted }}
            >
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const { override, setOverride } = useThemeControl();
  const changeDisplay = useSettings((s) => s.changeDisplay);
  const setChangeDisplay = useSettings((s) => s.setChangeDisplay);
  const portfolio = usePortfolio();
  const config = useConfig();
  const toast = useToast();

  const [resetAsk, setResetAsk] = useState(false);
  const [notifFill, setNotifFill] = useState(true);
  const [notifPrice, setNotifPrice] = useState(false);

  const email = session?.user.email ?? '';
  const name = email ? email.split('@')[0] : 'Kullanıcı';
  const initials = name.slice(0, 2).toLocaleUpperCase('tr-TR');
  const summary = portfolio.data?.byCurrency[0];
  const cur = summary?.currency ?? 'USD';
  const startText = config.data
    ? formatMoney(config.data.startingCash, cur)
    : '—';
  const themeValue = override ?? 'system';

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24, gap: 24 }}
    >
      <AppText variant="title" style={{ letterSpacing: -0.24 }}>Profil</AppText>

      <View style={styles.avatarRow}>
        <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
          <AppText variant="section" color="brandText">{initials}</AppText>
        </View>
        <View style={{ minWidth: 0, gap: 2 }}>
          <AppText variant="emphasis">{name}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>{email}</AppText>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={{ gap: 4 }}>
          <AppText variant="caption" color="muted">Sanal hesap değeri</AppText>
          <AppText variant="title" tabular>
            {summary ? formatMoney(summary.equity, cur) : '—'}
          </AppText>
          <AppText variant="caption" color="muted" tabular>
            Başlangıç {startText}
          </AppText>
        </View>
        {!resetAsk ? (
          <Pressable
            style={[styles.outlineBtn, { borderColor: c.border, backgroundColor: c.bg }]}
            onPress={() => setResetAsk(true)}
          >
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Hesabı sıfırla</AppText>
          </Pressable>
        ) : (
          <View style={{ gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
            <AppText variant="body">
              Tüm pozisyon ve emirlerin silinir, bakiyen başlangıca döner. Geri alınamaz.
            </AppText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                style={[styles.outlineBtn, { flex: 1, borderColor: c.border, backgroundColor: c.bg }]}
                onPress={() => setResetAsk(false)}
              >
                <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Vazgeç</AppText>
              </Pressable>
              <Pressable
                style={[styles.solidBtn, { flex: 1, backgroundColor: c.text }]}
                onPress={() => {
                  setResetAsk(false);
                  toast.show('Hesap sıfırlama — yakında');
                }}
              >
                <AppText variant="bodyMedium" style={{ fontWeight: '600', color: c.bg }}>Sıfırla</AppText>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <View>
        <AppText variant="caption" color="muted" style={styles.secLabel}>Görünüm</AppText>
        <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <AppText variant="body">Tema</AppText>
          <Segment
            width={200}
            value={themeValue}
            onChange={(v) => setOverride(v === 'system' ? null : v)}
            options={[
              { label: 'Açık', value: 'light' },
              { label: 'Koyu', value: 'dark' },
              { label: 'Sistem', value: 'system' },
            ]}
          />
        </View>
        <View style={styles.settingRow}>
          <View>
            <AppText variant="body">Değişim gösterimi</AppText>
            <AppText variant="caption" color="muted">Takip listesinde</AppText>
          </View>
          <Segment
            width={200}
            value={changeDisplay}
            onChange={setChangeDisplay}
            options={[
              { label: 'Yüzde', value: 'percent' },
              { label: 'Tutar', value: 'amount' },
            ]}
          />
        </View>
      </View>

      <View>
        <AppText variant="caption" color="muted" style={styles.secLabel}>Bildirimler</AppText>
        <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <View>
            <AppText variant="body">Emir gerçekleşti</AppText>
            <AppText variant="caption" color="muted">Fill olunca bildir</AppText>
          </View>
          <Toggle on={notifFill} onToggle={() => setNotifFill((v) => !v)} />
        </View>
        <View style={[styles.settingRow, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <View>
            <AppText variant="body">Fiyat uyarısı</AppText>
            <AppText variant="caption" color="muted">Takiptekiler için</AppText>
          </View>
          <Toggle on={notifPrice} onToggle={() => setNotifPrice((v) => !v)} />
        </View>
      </View>

      <View>
        <AppText variant="caption" color="muted" style={styles.secLabel}>Diğer</AppText>
        <View style={[styles.linkRow, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <AppText variant="body">Yardım ve destek</AppText>
          <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
        </View>
        <View style={[styles.linkRow, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <AppText variant="body">Gizlilik ve kullanım koşulları</AppText>
          <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
        </View>
        <View style={styles.linkRow}>
          <AppText variant="body">Sürüm</AppText>
          <AppText variant="body" color="muted" tabular>1.0.0</AppText>
        </View>
      </View>

      <Pressable
        style={[styles.outlineBtn, { borderColor: c.border, height: 48 }]}
        onPress={signOut}
      >
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Çıkış yap</AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  outlineBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secLabel: { fontWeight: '500', paddingBottom: 4 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 0,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    borderBottomWidth: 0,
  },
  seg: {
    height: 44,
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  segBtn: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: {
    position: 'absolute',
    top: 2,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
});

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { linkedAccounts, loginSessions } from '@/mock/data';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onToggle} style={[styles.switch, { backgroundColor: on ? theme.colors.brand : theme.colors.border }]}>
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

export default function SecurityScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [face, setFace] = useState(true);
  const [twoFa, setTwoFa] = useState(false);
  const [linked, setLinked] = useState(linkedAccounts);
  const [sessions, setSessions] = useState(loginSessions);

  const rules = [
    { label: 'En az 8 karakter', ok: next.length >= 8 },
    { label: 'Bir rakam', ok: /\d/.test(next) },
    { label: 'Bir büyük harf', ok: /[A-ZÇĞİÖŞÜ]/.test(next) },
  ];
  const valid = current.length > 0 && rules.every((r) => r.ok) && next === confirm;

  function submit() {
    setCurrent(''); setNext(''); setConfirm('');
    toast.show('Şifren güncellendi');
  }

  const pwInputStyle = [styles.pwInput, { color: c.text }];
  const others = sessions.filter((s) => !s.current).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>Şifre ve güvenlik</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.sectionHead}>
          <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>Şifreyi değiştir</AppText>
          <AppText variant="caption" color="muted">Son değişiklik 3 ay önce</AppText>
        </View>

        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          {[
            { label: 'Mevcut şifre', value: current, set: setCurrent },
            { label: 'Yeni şifre', value: next, set: setNext },
            { label: 'Yeni şifre tekrar', value: confirm, set: setConfirm },
          ].map((f) => (
            <View key={f.label} style={[styles.pwWrap, { borderColor: c.border, backgroundColor: c.surface }]}>
              <TextInput
                value={f.value}
                onChangeText={f.set}
                placeholder={f.label}
                placeholderTextColor={c.muted}
                secureTextEntry={!show}
                autoCapitalize="none"
                style={pwInputStyle}
              />
            </View>
          ))}

          <View style={styles.rulesRow}>
            <View style={{ gap: 6, paddingTop: 4 }}>
              {rules.map((r) => (
                <View key={r.label} style={styles.rule}>
                  <View style={[styles.check, { borderColor: r.ok ? c.brand : c.muted, backgroundColor: r.ok ? c.brand : 'transparent' }]}>
                    {r.ok ? (
                      <Svg width={10} height={10} viewBox="0 0 20 20" fill="none" stroke={c.bg} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M4.5 10.5l3.5 3.5 7.5-8" />
                      </Svg>
                    ) : null}
                  </View>
                  <AppText variant="caption" style={{ color: r.ok ? c.brandText : c.muted }}>{r.label}</AppText>
                </View>
              ))}
            </View>
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={6} style={{ height: 32, justifyContent: 'center', paddingHorizontal: 4 }}>
              <AppText variant="bodyMedium" color="brandText">{show ? 'Gizle' : 'Göster'}</AppText>
            </Pressable>
          </View>

          <Pressable
            onPress={submit}
            disabled={!valid}
            style={[styles.submit, { backgroundColor: valid ? c.brand : c.surface }]}
          >
            <AppText variant="bodyMedium" style={{ fontWeight: '600', color: valid ? '#FFFFFF' : c.muted }}>Şifreyi güncelle</AppText>
          </Pressable>
        </View>

        <AppText variant="caption" color="muted" style={styles.groupHead}>Giriş güvenliği</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          <ToggleRow label="Yüz ile giriş" hint="Face ID ile hızlı giriş" on={face} onToggle={() => setFace((v) => !v)} border />
          <ToggleRow label="İki adımlı doğrulama" hint="Girişte SMS kodu iste" on={twoFa} onToggle={() => setTwoFa((v) => !v)} border />
        </View>

        <AppText variant="caption" color="muted" style={styles.groupHead}>Bağlı hesaplar</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {linked.map((l) => (
            <View key={l.id} style={[styles.linkedRow, { borderBottomColor: c.border }]}>
              <View style={{ gap: 2, minWidth: 0 }}>
                <AppText variant="body">{l.name}</AppText>
                <AppText variant="caption" color="muted">{l.sub}</AppText>
              </View>
              <Pressable
                onPress={() => setLinked((prev) => prev.map((x) => x.id === l.id ? { ...x, connected: !x.connected, sub: x.connected ? 'Bağlı değil' : 'Bağlandı' } : x))}
                hitSlop={6}
                style={styles.linkBtn}
              >
                <AppText variant="bodyMedium" style={{ color: l.connected ? c.down : c.brandText }}>
                  {l.connected ? 'Bağlantıyı kes' : 'Bağla'}
                </AppText>
              </Pressable>
            </View>
          ))}
        </View>

        <AppText variant="caption" color="muted" style={styles.groupHead}>Açık oturumlar</AppText>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          {sessions.map((s) => (
            <View key={s.id} style={[styles.sessionRow, { borderBottomColor: c.border }]}>
              <View style={{ gap: 2, minWidth: 0 }}>
                <AppText variant="body">{s.device}</AppText>
                <AppText variant="caption" style={{ color: s.current ? c.brandText : c.muted }}>{s.sub}</AppText>
              </View>
              {!s.current ? (
                <Pressable onPress={() => setSessions((prev) => prev.filter((x) => x.id !== s.id))} hitSlop={6} style={styles.linkBtn}>
                  <AppText variant="bodyMedium" color="brandText">Çıkış yap</AppText>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        {others > 0 ? (
          <View style={{ padding: 16 }}>
            <Pressable
              onPress={() => setSessions((prev) => prev.filter((x) => x.current))}
              style={[styles.endAll, { borderColor: c.border }]}
            >
              <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Diğer tüm oturumlardan çık</AppText>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function ToggleRow({ label, hint, on, onToggle, border }: { label: string; hint: string; on: boolean; onToggle: () => void; border?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.toggleRow, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]}>
      <View style={{ gap: 2, minWidth: 0, flex: 1 }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="caption" color="muted">{hint}</AppText>
      </View>
      <Toggle on={on} onToggle={onToggle} />
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8 },
  pwWrap: { flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 14, paddingRight: 6, borderRadius: 12, borderWidth: 1 },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  rulesRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  submit: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  groupHead: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 8, fontWeight: '500' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  linkedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingLeft: 16, paddingRight: 8, borderBottomWidth: 1 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 56, paddingLeft: 16, paddingRight: 8, borderBottomWidth: 1 },
  linkBtn: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  endAll: { height: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});

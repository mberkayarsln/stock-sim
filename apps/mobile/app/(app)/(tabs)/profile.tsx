import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/auth-provider';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { formatNumber } from '@/format/money';
import { account, user } from '@/mock/data';

const CURRENCY = '₺';

export default function ProfileScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const toast = useToast();
  const [resetAsk, setResetAsk] = useState(false);

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, flexGrow: 1 }}
    >
      <AppText variant="title" style={{ paddingHorizontal: 16 }}>Profil</AppText>

      <View style={styles.avatarRow}>
        <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
          <AppText variant="section" color="brandText">{user.initials}</AppText>
        </View>
        <View style={{ minWidth: 0, gap: 2 }}>
          <AppText variant="emphasis">{user.fullName}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>{user.email}</AppText>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={{ gap: 4 }}>
          <AppText variant="caption" color="muted">Sanal hesap</AppText>
          <AppText variant="body" tabular>
            Başlangıç {CURRENCY}{formatNumber(account.startingCash)} · {account.startDate}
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
              Tüm pozisyon ve emirlerin silinir, bakiyen {CURRENCY}100.000'e döner. Bu işlem geri alınamaz.
            </AppText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={[styles.outlineBtn, { flex: 1, borderColor: c.border, backgroundColor: c.bg }]} onPress={() => setResetAsk(false)}>
                <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Vazgeç</AppText>
              </Pressable>
              <Pressable
                style={[styles.solidBtn, { flex: 1, backgroundColor: c.text }]}
                onPress={() => { setResetAsk(false); toast.show('Hesap sıfırlandı'); }}
              >
                <AppText variant="bodyMedium" style={{ fontWeight: '600', color: c.bg }}>Sıfırla</AppText>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <View style={[styles.menuGroup, { borderColor: c.border }]}>
        <MenuRow label="Kişisel bilgiler" border onPress={() => router.push('/(app)/personal-info')} />
        <MenuRow label="Şifre ve güvenlik" border onPress={() => router.push('/(app)/security')} />
        <MenuRow label="Ayarlar" onPress={() => router.push('/(app)/settings')} />
      </View>

      <View style={{ flex: 1 }} />
      <Pressable style={[styles.signOut, { borderColor: c.border }]} onPress={signOut}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>Çıkış yap</AppText>
      </Pressable>
    </ScrollView>
  );
}

function MenuRow({ label, border, onPress }: { label: string; border?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      style={[styles.menuRow, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]}
      onPress={onPress}
    >
      <AppText variant="body">{label}</AppText>
      <AppText style={{ fontSize: 20, color: theme.colors.muted }}>›</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 20 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  card: { marginHorizontal: 16, borderRadius: 16, padding: 16, gap: 12 },
  outlineBtn: { height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  solidBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuGroup: { marginTop: 16, borderTopWidth: 1, borderBottomWidth: 1 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
  },
  signOut: { height: 48, marginHorizontal: 16, marginTop: 24, marginBottom: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

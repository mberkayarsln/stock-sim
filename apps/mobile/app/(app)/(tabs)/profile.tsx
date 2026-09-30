import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/auth-provider';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

export default function ProfileScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();

  const email = session?.user.email ?? '';
  const name = email ? email.split('@')[0] : 'Yatırımcı';
  const initials = name.slice(0, 2).toLocaleUpperCase('tr');

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, flexGrow: 1 }}>
      <AppText variant="title" style={{ paddingHorizontal: 16 }}>Profil</AppText>

      <View style={styles.avatarRow}>
        <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
          <AppText variant="section" color="brandText">{initials}</AppText>
        </View>
        <View style={{ minWidth: 0, gap: 2 }}>
          <AppText variant="emphasis">{name}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>{email}</AppText>
        </View>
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
    <Pressable style={[styles.menuRow, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]} onPress={onPress}>
      <AppText variant="body">{label}</AppText>
      <AppText style={{ fontSize: 20, color: theme.colors.muted }}>›</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 20 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  menuGroup: { borderTopWidth: 1, borderBottomWidth: 1 },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 16 },
  signOut: { height: 48, marginHorizontal: 16, marginTop: 24, marginBottom: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

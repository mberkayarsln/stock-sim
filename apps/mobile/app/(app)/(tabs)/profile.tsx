import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/auth-provider';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useDeleteAccount, useProfile } from '@/api/hooks';
import { useDisplayName } from '@/auth/use-display-name';
import { Skeleton } from '@/components/skeleton';
import { supabase } from '@/auth/supabase';
import { appleAuthorizationCode } from '@/auth/oauth';
import { hasAppleIdentity } from '@/auth/sign-in-method';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';

export default function ProfileScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const { t } = useTranslation();

  const profile = useProfile();
  const email = profile.data?.email ?? session?.user.email ?? '';
  const { full: name, initials, loading: nameLoading } = useDisplayName(t('common.investor'));
  const toast = useToast();
  const deleteAccount = useDeleteAccount();

  const runDelete = async () => {
    let appleCode: string | undefined;
    if (Platform.OS === 'ios' && hasAppleIdentity(session)) {
      const code = await appleAuthorizationCode();
      if (!code) return;
      appleCode = code;
    }
    await deleteAccount.mutateAsync({ appleAuthorizationCode: appleCode });
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  };

  const confirmDelete = () => {
    Alert.alert(t('profile.deleteTitle'), t('profile.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.deleteConfirm'),
        style: 'destructive',
        onPress: () => {
          runDelete().catch(() => toast.show(t('profile.deleteFailed')));
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, flexGrow: 1 }}>
      <AppText variant="title" style={{ paddingHorizontal: 16 }}>{t('profile.title')}</AppText>

      <View style={styles.avatarRow}>
        <View style={[styles.avatar, { backgroundColor: c.brandSubtle }]}>
          {nameLoading ? null : <AppText variant="section" color="brandText">{initials}</AppText>}
        </View>
        <View style={{ minWidth: 0, gap: 2 }}>
          {nameLoading ? <Skeleton width={140} height={18} /> : <AppText variant="emphasis">{name}</AppText>}
          <AppText variant="caption" color="muted" numberOfLines={1}>{email}</AppText>
        </View>
      </View>

      <View style={[styles.menuGroup, { borderColor: c.border }]}>
        <MenuRow label={t('profile.personal')} border onPress={() => router.push('/(app)/personal-info')} />
        <MenuRow label={t('profile.security')} border onPress={() => router.push('/(app)/security')} />
        <MenuRow label={t('profile.settings')} onPress={() => router.push('/(app)/settings')} />
      </View>

      <View style={{ flex: 1 }} />
      <Pressable style={[styles.signOut, { borderColor: c.border }]} onPress={signOut}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('profile.signOut')}</AppText>
      </Pressable>
      <Pressable style={styles.deleteAccount} onPress={confirmDelete} disabled={deleteAccount.isPending} hitSlop={6}>
        {deleteAccount.isPending ? (
          <ActivityIndicator color={c.down} />
        ) : (
          <AppText variant="bodyMedium" style={{ color: c.down }}>{t('profile.deleteAccount')}</AppText>
        )}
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
  signOut: { height: 48, marginHorizontal: 16, marginTop: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  deleteAccount: { height: 44, marginHorizontal: 16, marginTop: 8, marginBottom: 16, alignItems: 'center', justifyContent: 'center' },
});

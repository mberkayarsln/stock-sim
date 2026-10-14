import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/auth-provider';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useDeleteAccount, useProfile, useUpdateProfile } from '@/api/hooks';
import { Avatar } from '@/components/avatar';
import { AvatarSheet } from '@/profile/avatar-sheet';
import { useDisplayName } from '@/auth/use-display-name';
import { Skeleton } from '@/components/skeleton';
import { supabase } from '@/auth/supabase';
import { appleAuthorizationCode } from '@/auth/oauth';
import { hasAppleIdentity } from '@/auth/sign-in-method';
import { useToast } from '@/components/toast';
import { useIsGuest } from '@/auth/guest';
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
  const guest = useIsGuest();
  const updateProfile = useUpdateProfile();
  const [avatarOpen, setAvatarOpen] = useState(false);

  const chooseAvatar = (avatar: string | null) => {
    setAvatarOpen(false);
    updateProfile.mutate({ avatar }, { onError: () => toast.show(t('avatar.saveFailed')) });
  };

  const confirmGuestSignOut = () => {
    Alert.alert(t('guest.signOutTitle'), t('guest.signOutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.signOut'), style: 'destructive', onPress: () => signOut() },
    ]);
  };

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
        <Pressable onPress={() => setAvatarOpen(true)} hitSlop={6} accessibilityLabel={t('avatar.title')}>
          <Avatar avatar={profile.data?.avatar} initials={nameLoading ? '' : initials} size={56} />
          <View style={[styles.editBadge, { backgroundColor: c.brand, borderColor: c.bg }]}>
            <Svg width={11} height={11} viewBox="0 0 20 20" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M13.5 3.5l3 3L7 16H4v-3z" />
            </Svg>
          </View>
        </Pressable>
        <View style={{ minWidth: 0, gap: 2 }}>
          {guest ? (
            <AppText variant="emphasis">{t('guest.name')}</AppText>
          ) : nameLoading ? (
            <Skeleton width={140} height={18} />
          ) : (
            <AppText variant="emphasis">{name}</AppText>
          )}
          <AppText variant="caption" color="muted" numberOfLines={1}>{guest ? t('guest.noAccount') : email}</AppText>
        </View>
      </View>

      {guest ? (
        <View style={[styles.guestCard, { backgroundColor: c.brandSubtle }]}>
          <View style={{ gap: 4 }}>
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('guest.cardTitle')}</AppText>
            <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('guest.cardBody')}</AppText>
          </View>
          <Pressable style={[styles.guestButton, { backgroundColor: c.brand }]} onPress={() => router.push('/(app)/create-account')}>
            <AppText variant="bodyMedium" style={{ color: '#FFFFFF', fontWeight: '600' }}>{t('guest.createAccount')}</AppText>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.menuGroup, { borderColor: c.border }]}>
        {guest ? null : <MenuRow label={t('profile.personal')} border onPress={() => router.push('/(app)/personal-info')} />}
        {guest ? null : <MenuRow label={t('profile.security')} border onPress={() => router.push('/(app)/security')} />}
        <MenuRow label={t('profile.settings')} onPress={() => router.push('/(app)/settings')} />
      </View>

      <View style={{ flex: 1 }} />
      <Pressable style={[styles.signOut, { borderColor: c.border }]} onPress={guest ? confirmGuestSignOut : signOut}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('profile.signOut')}</AppText>
      </Pressable>
      {guest ? null : (
        <Pressable style={styles.deleteAccount} onPress={confirmDelete} disabled={deleteAccount.isPending} hitSlop={6}>
          {deleteAccount.isPending ? (
            <ActivityIndicator color={c.down} />
          ) : (
            <AppText variant="bodyMedium" style={{ color: c.down }}>{t('profile.deleteAccount')}</AppText>
          )}
        </Pressable>
      )}
      <AvatarSheet open={avatarOpen} selected={profile.data?.avatar ?? null} onSelect={chooseAvatar} onClose={() => setAvatarOpen(false)} />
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
  guestCard: { marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: 16, gap: 12 },
  guestButton: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 20 },
  editBadge: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  menuGroup: { borderTopWidth: 1, borderBottomWidth: 1 },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 16 },
  signOut: { height: 48, marginHorizontal: 16, marginTop: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  deleteAccount: { height: 44, marginHorizontal: 16, marginTop: 8, marginBottom: 16, alignItems: 'center', justifyContent: 'center' },
});

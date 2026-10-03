import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useProfile, useUpdateProfile } from '@/api/hooks';
import { Skeleton } from '@/components/skeleton';
import { useTranslation } from 'react-i18next';
import { nameError } from '@/auth/validation';

export default function PersonalInfoScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const profile = useProfile();
  const update = useUpdateProfile();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile.data) {
      setFirstName(profile.data.firstName ?? '');
      setLastName(profile.data.lastName ?? '');
    }
  }, [profile.data]);

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setDirty(true);
    setSaved(false);
  };

  const nameMessage = (code: ReturnType<typeof nameError>) =>
    code === 'required' ? t('validation.required') : code === 'invalid' ? t('validation.nameInvalid') : code === 'tooLong' ? t('validation.nameTooLong') : null;
  const firstNameError = dirty ? nameMessage(nameError(firstName)) : null;
  const lastNameError = dirty ? nameMessage(nameError(lastName)) : null;
  const canSave = dirty && !firstNameError && !lastNameError && !update.isPending;
  const clean = (name: string) => name.trim().replace(/\s+/g, ' ');

  async function save() {
    if (!canSave) return;
    await update.mutateAsync({ firstName: clean(firstName), lastName: clean(lastName) });
    setDirty(false);
    setSaved(true);
  }

  const inputStyle = [styles.input, { borderColor: c.border, backgroundColor: c.surface, color: c.text }];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={6} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('personal.title')}</AppText>
        <Pressable onPress={save} disabled={!canSave} hitSlop={6} style={styles.save}>
          <AppText variant="emphasis" style={{ color: canSave ? c.brandText : c.muted }}>{t('personal.save')}</AppText>
        </Pressable>
      </View>

      {profile.isLoading ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1, gap: 6 }}><Skeleton width={40} height={12} /><Skeleton height={48} radius={12} /></View>
            <View style={{ flex: 1, gap: 6 }}><Skeleton width={50} height={12} /><Skeleton height={48} radius={12} /></View>
          </View>
          <View style={{ gap: 6 }}><Skeleton width={60} height={12} /><Skeleton height={48} radius={12} /></View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Field style={{ flex: 1 }} label={t('personal.firstName')} value={firstName} onChange={edit(setFirstName)} inputStyle={[inputStyle, firstNameError ? { borderColor: c.down } : null]} muted={c.muted} hint={firstNameError ?? undefined} hintColor={c.down} />
              <Field style={{ flex: 1 }} label={t('personal.lastName')} value={lastName} onChange={edit(setLastName)} inputStyle={[inputStyle, lastNameError ? { borderColor: c.down } : null]} muted={c.muted} hint={lastNameError ?? undefined} hintColor={c.down} />
            </View>
            <View style={{ gap: 6 }}>
              <AppText variant="caption" color="muted">{t('personal.email')}</AppText>
              <View style={[styles.input, styles.readonly, { borderColor: c.border, backgroundColor: c.surface }]}>
                <AppText variant="body" color="muted" numberOfLines={1}>{profile.data?.email ?? ''}</AppText>
              </View>
            </View>
          </View>

          {saved ? (
            <View style={[styles.banner, { backgroundColor: c.brandSubtle }]}>
              <AppText variant="bodyMedium" color="brandText">{t('personal.saved')}</AppText>
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Field({
  label, value, onChange, inputStyle, muted, hint, hintColor, keyboardType, style,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  inputStyle: any;
  muted: string;
  hint?: string;
  hintColor?: string;
  keyboardType?: 'phone-pad';
  style?: any;
}) {
  return (
    <View style={[{ gap: 6, minWidth: 0 }, style]}>
      <AppText variant="caption" color="muted">{label}</AppText>
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboardType} placeholderTextColor={muted} style={inputStyle} />
      {hint ? <AppText variant="caption" style={{ color: hintColor }}>{hint}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  save: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  input: { height: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, fontSize: 15 },
  readonly: { justifyContent: 'center' },
  banner: { marginHorizontal: 16, marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
});

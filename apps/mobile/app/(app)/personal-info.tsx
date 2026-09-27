import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { user } from '@/mock/data';

export default function PersonalInfoScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [birth, setBirth] = useState(user.birthDate);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setDirty(true);
    setSaved(false);
  };

  function save() {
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
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>Kişisel bilgiler</AppText>
        <Pressable onPress={save} disabled={!dirty} hitSlop={6} style={styles.save}>
          <AppText variant="emphasis" style={{ color: dirty ? c.brandText : c.muted }}>Kaydet</AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field style={{ flex: 1 }} label="Ad" value={firstName} onChange={edit(setFirstName)} inputStyle={inputStyle} muted={c.muted} />
            <Field style={{ flex: 1 }} label="Soyad" value={lastName} onChange={edit(setLastName)} inputStyle={inputStyle} muted={c.muted} />
          </View>
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color="muted">E-posta</AppText>
            <TextInput value={email} onChangeText={edit(setEmail)} keyboardType="email-address" autoCapitalize="none" placeholderTextColor={c.muted} style={inputStyle} />
            <AppText variant="caption" style={{ color: c.up }}>Doğrulandı</AppText>
          </View>
          <Field label="Telefon" value={phone} onChange={edit(setPhone)} inputStyle={inputStyle} muted={c.muted} keyboardType="phone-pad" />
          <Field label="Doğum tarihi" value={birth} onChange={edit(setBirth)} inputStyle={inputStyle} muted={c.muted} hint="YYYY-AA-GG" hintColor={c.muted} />
        </View>

        {saved ? (
          <View style={[styles.banner, { backgroundColor: c.brandSubtle }]}>
            <AppText variant="bodyMedium" color="brandText">Bilgilerin kaydedildi</AppText>
          </View>
        ) : null}

        <View style={{ flex: 1 }} />
        <Pressable style={styles.delete} onPress={() => router.back()}>
          <AppText variant="bodyMedium" color="muted">Hesabı sil</AppText>
        </Pressable>
      </ScrollView>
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
  banner: { marginHorizontal: 16, marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  delete: { height: 44, marginHorizontal: 16, marginTop: 32, alignItems: 'center', justifyContent: 'center' },
});

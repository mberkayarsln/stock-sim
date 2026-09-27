import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/auth/supabase';
import { signInWithApple, signInWithProvider, OAuthProvider } from '@/auth/oauth';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';

export default function SignIn() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const c = theme.colors;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) toast.show(error.message);
    setLoading(false);
  }

  async function oauth(provider: OAuthProvider) {
    try {
      await signInWithProvider(provider);
    } catch (e) {
      toast.show(`Giriş hatası: ${String(e)}`);
    }
  }

  async function apple() {
    if (Platform.OS !== 'ios') {
      return oauth('apple');
    }
    try {
      await signInWithApple();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      toast.show(`Apple giriş hatası: ${String(e)}`);
    }
  }

  async function signUp() {
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) toast.show(error.message);
    else if (!data.session) toast.show('Kayıt oldu — e-posta doğrulaması gerekebilir.');
    setLoading(false);
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={styles.logoRow}>
        <View style={[styles.logo, { backgroundColor: c.brand }]} />
        <AppText variant="emphasis">Borsa Sim</AppText>
      </View>

      <View style={{ gap: 8, marginTop: 16 }}>
        <AppText variant="display" style={{ lineHeight: 37 }}>
          Sanal parayla, gerçek piyasada.
        </AppText>
        <AppText variant="body" color="muted">
          ₺100.000 sanal bakiyeyle başla, BIST verisiyle risksiz pratik yap.
        </AppText>
      </View>

      <View style={{ gap: 8 }}>
        <Pressable
          style={[styles.btn, { backgroundColor: c.text }]}
          onPress={apple}
        >
          <AppText variant="emphasis" style={{ color: c.bg }}> Apple ile devam et</AppText>
        </Pressable>
        <Pressable
          style={[styles.btn, styles.outline, { borderColor: c.border }]}
          onPress={() => oauth('google')}
        >
          <AppText variant="emphasis" style={{ fontWeight: '700' }}>G</AppText>
          <AppText variant="emphasis">  Google ile devam et</AppText>
        </Pressable>
      </View>

      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: c.border }]} />
        <AppText variant="caption" color="muted">veya e-posta ile</AppText>
        <View style={[styles.line, { backgroundColor: c.border }]} />
      </View>

      <View style={{ gap: 12 }}>
        <View style={{ gap: 6 }}>
          <AppText variant="caption" color="muted">E-posta</AppText>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ad@ornek.com"
            placeholderTextColor={c.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={[styles.input, { borderColor: c.border, backgroundColor: c.surface, color: c.text }]}
          />
        </View>
        <View style={{ gap: 6 }}>
          <AppText variant="caption" color="muted">Şifre</AppText>
          <View style={[styles.pwWrap, { borderColor: c.border, backgroundColor: c.surface }]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="En az 8 karakter"
              placeholderTextColor={c.muted}
              secureTextEntry={!showPw}
              style={[styles.pwInput, { color: c.text }]}
            />
            <Pressable onPress={() => setShowPw((s) => !s)} style={styles.pwToggle}>
              <AppText variant="bodyMedium" color="brandText">
                {showPw ? 'Gizle' : 'Göster'}
              </AppText>
            </Pressable>
          </View>
        </View>
        <Pressable style={{ alignSelf: 'flex-end' }} onPress={() => toast.show('Şifre sıfırlama — yakında')}>
          <AppText variant="bodyMedium" color="brandText">Şifremi unuttum</AppText>
        </Pressable>
      </View>

      <Pressable
        style={[styles.btn, { backgroundColor: c.brand }]}
        onPress={signIn}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>Giriş yap</AppText>
        )}
      </Pressable>

      <View style={{ flex: 1 }} />
      <Pressable onPress={signUp} style={{ alignItems: 'center' }}>
        <AppText variant="body" color="muted">
          Hesabın yok mu? <AppText color="brandText" style={{ fontWeight: '500' }}>Kayıt ol</AppText>
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, gap: 24 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 28, height: 28, borderRadius: 8 },
  btn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  outline: { borderWidth: 1, backgroundColor: 'transparent' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1 },
  input: { height: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, fontSize: 15 },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  pwInput: { flex: 1, minWidth: 0, fontSize: 15 },
  pwToggle: { height: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8 },
});

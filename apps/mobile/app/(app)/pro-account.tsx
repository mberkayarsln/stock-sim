import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { AppleLogo } from '@/components/apple-logo';
import { Illustration } from '@/illustrations/themed-svg';
import { useLinkAccount } from '@/auth/use-link-account';

export default function ProAccountScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { busy, link } = useLinkAccount(() => router.replace('/(app)/pro'));
  const slide = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  }, [slide]);

  return (
    <View style={styles.fill}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={() => router.back()} />
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) + 12 },
          { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 520] }) }] },
        ]}
      >
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
        </View>
        <Illustration name="pro-account" style={{ width: 72 }} />
        <View style={styles.texts}>
          <AppText variant="section" style={styles.center}>{t('pro.account.title')}</AppText>
          <AppText variant="body" color="muted" style={[styles.center, { lineHeight: 22 }]}>{t('pro.account.body')}</AppText>
        </View>
        <View style={styles.buttons}>
          <Pressable style={[styles.btn, { backgroundColor: c.text }]} onPress={() => link('apple')} disabled={!!busy}>
            {busy === 'apple' ? (
              <ActivityIndicator color={c.bg} />
            ) : (
              <>
                <AppleLogo size={18} color={c.bg} />
                <AppText variant="emphasis" style={{ color: c.bg }}>{t('guest.withApple')}</AppText>
              </>
            )}
          </Pressable>
          <Pressable style={[styles.btn, styles.outline, { borderColor: c.border }]} onPress={() => link('google')} disabled={!!busy}>
            {busy === 'google' ? <ActivityIndicator /> : <AppText variant="emphasis">{t('guest.withGoogle')}</AppText>}
          </Pressable>
          <Pressable style={styles.cancel} onPress={() => router.back()}>
            <AppText variant="bodyMedium" color="brandText">{t('common.cancel')}</AppText>
          </Pressable>
        </View>
        <AppText variant="caption" color="muted" style={[styles.center, { lineHeight: 18 }]}>
          {t('pro.account.legalPrefix')}
          <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }} onPress={() => router.push('/legal?tab=terms')}>{t('pro.terms')}</AppText>
          {t('pro.account.legalAnd')}
          <AppText variant="caption" color="brandText" style={{ fontWeight: '500' }} onPress={() => router.push('/legal?tab=privacy')}>{t('pro.privacy')}</AppText>
          {t('pro.account.legalSuffix')}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, alignItems: 'center' },
  handleWrap: { paddingTop: 8, paddingBottom: 16 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  texts: { marginTop: 16, alignItems: 'center', gap: 8 },
  center: { textAlign: 'center' },
  buttons: { alignSelf: 'stretch', marginTop: 24, gap: 8 },
  btn: { height: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  outline: { borderWidth: 1 },
  cancel: { height: 44, alignItems: 'center', justifyContent: 'center' },
});

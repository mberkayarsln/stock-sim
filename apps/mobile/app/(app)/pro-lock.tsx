import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { ProFeature } from '@/api/types';
import { ProGateContext } from '@/pro/pro-gate';

const ART: Record<ProFeature, string> = {
  OPTIONS: 'pro-locked-options',
  AI: 'pro-locked-ai',
  ALERTS: 'pro-locked-alerts',
  LESSONS: 'pro-locked-lessons',
  RESET: 'pro-reset',
};

function copyFor(feature: ProFeature, context: ProGateContext, t: (key: string, o?: Record<string, unknown>) => string) {
  if (feature === 'LESSONS' && context.optionLesson) {
    return { eyebrow: t('pro.lock.optionLessonEyebrow'), title: t('pro.lock.optionLessonTitle'), body: t('pro.lock.optionLessonBody') };
  }
  if (feature === 'LESSONS' && context.level) {
    const { n, title, lessons } = context.level;
    return {
      eyebrow: t('pro.lock.levelEyebrow', { n, count: lessons }),
      title: t('pro.lock.levelTitle', { title }),
      body: t('pro.lock.levelBody', { title }),
    };
  }
  const key = feature.toLowerCase();
  return { title: t(`pro.lock.${key}Title`), body: t(`pro.lock.${key}Body`), note: feature === 'OPTIONS' ? t('pro.lock.optionsNote') : undefined };
}

const FEATURES: ProFeature[] = ['OPTIONS', 'AI', 'ALERTS', 'LESSONS', 'RESET'];

export default function ProLockScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ feature?: string; optionLesson?: string; level?: string; levelTitle?: string; lessons?: string }>();
  const feature = FEATURES.find((f) => f === params.feature) ?? 'LESSONS';
  const context: ProGateContext = {
    optionLesson: params.optionLesson === '1',
    level: params.level ? { n: Number(params.level), title: params.levelTitle ?? '', lessons: Number(params.lessons ?? 0) } : undefined,
  };
  const copy = copyFor(feature, context, t as never);
  const slide = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  }, [slide]);

  const close = () => router.back();
  const explore = () => router.replace('/(app)/pro');

  return (
    <View style={styles.fill}>
      <Pressable style={[styles.overlay, { backgroundColor: c.overlay }]} onPress={close} />
      {copy ? (
        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) + 12 },
            { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 480] }) }] },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: c.border }]} />
          </View>
          <Illustration name={ART[feature]} style={styles.art} />
          <View style={styles.texts}>
            {copy.eyebrow ? <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>{copy.eyebrow}</AppText> : null}
            <AppText variant="section" style={styles.center}>{copy.title}</AppText>
            <AppText variant="body" color="muted" style={[styles.center, { lineHeight: 22 }]}>{copy.body}</AppText>
            {copy.note ? <AppText variant="caption" color="muted" style={[styles.center, { lineHeight: 18 }]}>{copy.note}</AppText> : null}
          </View>
          <View style={{ alignSelf: 'stretch', marginTop: 24, gap: 4 }}>
            <PrimaryButton label={t('pro.explore')} onPress={explore} />
            <Pressable onPress={close} style={styles.later}>
              <AppText variant="bodyMedium" color="brandText">{t('pro.notNow')}</AppText>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  overlay: { ...StyleSheet.absoluteFillObject },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, alignItems: 'center' },
  handleWrap: { paddingTop: 8, paddingBottom: 16 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  art: { width: 72 },
  texts: { marginTop: 16, alignItems: 'center', gap: 8 },
  center: { textAlign: 'center' },
  later: { height: 44, alignItems: 'center', justifyContent: 'center' },
});

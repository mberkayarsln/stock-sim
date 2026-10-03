import { useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';
import { useTranslation } from 'react-i18next';

interface Slide {
  art: string;
  n: 1 | 2 | 3 | 4;
}

const SLIDES: Slide[] = [
  { art: 'onboarding-1', n: 1 },
  { art: 'onboarding-2', n: 2 },
  { art: 'onboarding-3', n: 3 },
  { art: 'onboarding-4', n: 4 },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  const { t } = useTranslation();

  const last = index === SLIDES.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndex(Math.max(0, Math.min(SLIDES.length - 1, page)));
  };

  const next = () => (last ? onDone() : scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true }));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.top}>
        <Pressable onPress={onDone} hitSlop={8} style={styles.skip}>
          <AppText variant="bodyMedium" color="muted">{t('common.skip')}</AppText>
        </Pressable>
      </View>

      <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {height > 0 ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
          >
            {SLIDES.map((slide) => (
              <View key={slide.n} style={{ width, height, paddingHorizontal: 24, paddingTop: 8, gap: 32 }}>
                <Illustration name={slide.art} fill />
                <View style={{ gap: 12, minHeight: 170 }}>
                  <AppText style={styles.title}>{t(`onboarding.title${slide.n}`)}</AppText>
                  <AppText variant="emphasis" color="muted" style={{ fontWeight: '400', lineHeight: 25 }}>{t(`onboarding.body${slide.n}`)}</AppText>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : null}
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 28, gap: 20 }}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, { width: i === index ? 20 : 6, backgroundColor: i === index ? c.brand : c.border }]} />
          ))}
        </View>
        <Pressable style={[styles.button, { backgroundColor: c.brand }]} onPress={next}>
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{last ? t('onboarding.start') : t('common.next')}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { height: 44, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 12 },
  skip: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64, lineHeight: 37 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  button: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';

interface Slide {
  art: string;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  { art: 'onboarding-1', title: 'Sanal bakiye, gerçek piyasa', body: 'Gerçek hisse fiyatlarıyla işlem yaparsınız; kullanılan para ise sanaldır. Piyasayı kayıp riski olmadan öğrenebilirsiniz.' },
  { art: 'onboarding-2', title: 'Anlık fiyatlar', body: "Fiyatlar ABD'deki IEX borsasında gerçekleşen işlemlerden anlık olarak alınır. Başka kaynaklardaki fiyatlarla küçük farklar görülebilir." },
  { art: 'onboarding-3', title: 'Uygulamalı eğitim', body: 'Öğren sekmesindeki kısa dersler sizi adım adım yönlendirir; her derste uygulama içinde yapılacak küçük bir görev bulunur.' },
  { art: 'onboarding-4', title: 'Simülasyon ortamı', body: 'Uygulamada gerçek para veya gerçek hisse işlemi yoktur. İçerikler yatırım tavsiyesi değildir.' },
];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);

  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  const next = () => (last ? onDone() : setIndex((i) => i + 1));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.top}>
        <Pressable onPress={onDone} hitSlop={8} style={styles.skip}>
          <AppText variant="bodyMedium" color="muted">Atla</AppText>
        </Pressable>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 8, gap: 32 }}>
        <Illustration name={slide.art} fill />
        <View style={{ gap: 12, minHeight: 170 }}>
          <AppText style={styles.title}>{slide.title}</AppText>
          <AppText variant="emphasis" color="muted" style={{ fontWeight: '400', lineHeight: 25 }}>{slide.body}</AppText>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 28, gap: 20 }}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, { width: i === index ? 20 : 6, backgroundColor: i === index ? c.brand : c.border }]} />
          ))}
        </View>
        <Pressable style={[styles.button, { backgroundColor: c.brand }]} onPress={next}>
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{last ? 'Başla' : 'İleri'}</AppText>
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

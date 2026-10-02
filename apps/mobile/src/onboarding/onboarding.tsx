import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

type IconName = 'wallet' | 'bolt' | 'book' | 'shield';

interface Slide {
  icon: IconName;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  { icon: 'wallet', title: 'Sanal bakiye, gerçek piyasa', body: 'Gerçek hisse fiyatlarıyla işlem yaparsınız; kullanılan para ise sanaldır. Piyasayı kayıp riski olmadan öğrenebilirsiniz.' },
  { icon: 'bolt', title: 'Anlık fiyatlar', body: "Fiyatlar ABD'deki IEX borsasında gerçekleşen işlemlerden anlık olarak alınır. Başka kaynaklardaki fiyatlarla küçük farklar görülebilir." },
  { icon: 'book', title: 'Uygulamalı eğitim', body: 'Öğren sekmesindeki kısa dersler sizi adım adım yönlendirir; her derste uygulama içinde yapılacak küçük bir görev bulunur.' },
  { icon: 'shield', title: 'Simülasyon ortamı', body: 'Uygulamada gerçek para veya gerçek hisse işlemi yoktur. İçerikler yatırım tavsiyesi değildir.' },
];

function Illustration({ icon, color }: { icon: IconName; color: string }) {
  const p = { stroke: color, strokeWidth: 2, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (icon === 'wallet') {
    return (
      <Svg width={64} height={64} viewBox="0 0 48 48">
        <Rect x={8} y={13} width={32} height={24} rx={5} {...p} />
        <Path d="M8 20h32" {...p} />
        <Circle cx={32} cy={28} r={2.5} fill={color} stroke="none" />
      </Svg>
    );
  }
  if (icon === 'bolt') {
    return (
      <Svg width={64} height={64} viewBox="0 0 48 48">
        <Path d="M26 6L12 26h10l-2 16 16-22H26z" {...p} />
      </Svg>
    );
  }
  if (icon === 'book') {
    return (
      <Svg width={64} height={64} viewBox="0 0 48 48">
        <Path d="M24 12c-4-3-10-3-14-2v24c4-1 10-1 14 2 4-3 10-3 14-2V10c-4-1-10-1-14 2z" {...p} />
        <Path d="M24 12v24" {...p} />
      </Svg>
    );
  }
  return (
    <Svg width={64} height={64} viewBox="0 0 48 48">
      <Path d="M24 6l14 5v9c0 9-6 15-14 18-8-3-14-9-14-18v-9z" {...p} />
      <Path d="M18 24l4 4 8-9" {...p} />
    </Svg>
  );
}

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
        <View style={[styles.illustration, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.iconWrap, { backgroundColor: c.brandSubtle }]}>
            <Illustration icon={slide.icon} color={c.brandText} />
          </View>
        </View>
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
  illustration: { flex: 1, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '600', letterSpacing: -0.64, lineHeight: 37 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  button: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

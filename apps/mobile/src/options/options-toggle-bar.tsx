import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

const BUTTON = 52;
const GAP = 8;

export function OptionsToggleBar({ symbol, children }: { symbol: string; children: React.ReactNode }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: open ? 1 : 0, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [open, progress]);

  const fade = (from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const spin = (from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${to}deg`] });

  return (
    <View style={styles.wrap}>
      <Animated.View
        pointerEvents={open ? 'none' : 'auto'}
        style={[styles.trade, { opacity: fade(1, 0), transform: [{ translateX: fade(0, -12) }] }]}
      >
        {children}
      </Animated.View>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[styles.optionsSlot, { opacity: progress, transform: [{ translateX: fade(12, 0) }] }]}
      >
        <Pressable
          style={[styles.optionsBtn, { borderColor: c.border, backgroundColor: c.bg }]}
          onPress={() => {
            setOpen(false);
            router.push(`/(app)/options/${symbol}`);
          }}
        >
          <AppText variant="emphasis">{t('options.title')}</AppText>
        </Pressable>
      </Animated.View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityLabel={open ? t('options.closeMenu') : t('options.moreActions')}
        style={[styles.toggle, { borderColor: c.border, backgroundColor: c.bg }]}
      >
        <Animated.View style={[styles.icon, { opacity: fade(1, 0), transform: [{ rotate: spin(0, 90) }] }]}>
          <Svg width={20} height={20} viewBox="0 0 20 20" fill={c.text}>
            <Circle cx={4} cy={10} r={1.8} />
            <Circle cx={10} cy={10} r={1.8} />
            <Circle cx={16} cy={10} r={1.8} />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.icon, { opacity: progress, transform: [{ rotate: spin(-90, 0) }] }]}>
          <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={2} strokeLinecap="round">
            <Path d="M5 5l10 10M15 5L5 15" />
          </Svg>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, height: BUTTON },
  trade: { position: 'absolute', left: 0, top: 0, right: BUTTON + GAP, height: BUTTON, flexDirection: 'row', gap: GAP },
  optionsSlot: { position: 'absolute', right: BUTTON + GAP, top: 0 },
  optionsBtn: { height: BUTTON, width: 168, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  toggle: { position: 'absolute', right: 0, top: 0, width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, borderWidth: 1 },
  icon: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});

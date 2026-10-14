import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';

export const AVATARS = ['bull', 'bear', 'owl', 'turtle', 'fox', 'lion', 'eagle', 'whale', 'rabbit', 'panda'] as const;

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '').slice(0, 2);
  return letters.toLocaleUpperCase();
}

export function Avatar({ avatar, initials, size, style }: { avatar: string | null | undefined; initials: string; size: number; style?: StyleProp<ViewStyle> }) {
  const { colors: c } = useTheme();
  if (avatar && (AVATARS as readonly string[]).includes(avatar)) {
    return <Illustration name={`avatar-${avatar}`} style={[{ width: size }, style]} />;
  }
  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.brandSubtle }, style]}>
      <AppText style={{ fontSize: Math.round(size * 0.36), fontWeight: '600', color: c.brandText }}>{initials}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});

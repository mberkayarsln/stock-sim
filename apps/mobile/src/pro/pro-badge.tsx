import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '@/components/app-text';

const PRO_BG = '#00C4A7';
const PRO_INK = '#0D1421';

export function ProBadge({ size = 'S', style }: { size?: 'S' | 'M'; style?: StyleProp<ViewStyle> }) {
  const m = size === 'M';
  return (
    <View style={[styles.badge, m ? styles.m : styles.s, style]}>
      <Svg width={m ? 11 : 9} height={m ? 11 : 9} viewBox="0 0 10 10">
        <Path d="M5 0Q5.9 4.1 10 5Q5.9 5.9 5 10Q4.1 5.9 0 5Q4.1 4.1 5 0Z" fill={PRO_INK} />
      </Svg>
      <AppText style={[styles.text, m ? styles.textM : styles.textS]}>PRO</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', backgroundColor: PRO_BG },
  s: { height: 18, paddingLeft: 5, paddingRight: 6, borderRadius: 6, gap: 3 },
  m: { height: 24, paddingLeft: 7, paddingRight: 8, borderRadius: 8, gap: 4 },
  text: { color: PRO_INK, fontWeight: '700', letterSpacing: 0.5, includeFontPadding: false },
  textS: { fontSize: 11, lineHeight: 13 },
  textM: { fontSize: 13, lineHeight: 16 },
});

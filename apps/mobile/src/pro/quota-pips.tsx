import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';

export function QuotaPips({ left, total, label }: { left: number; total: number; label: string }) {
  const { colors: c } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.pips}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.pip, { backgroundColor: i < left ? c.brand : c.border }]} />
        ))}
      </View>
      <AppText variant="caption" color="muted" style={{ flexShrink: 1 }}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pips: { flexDirection: 'row', gap: 3 },
  pip: { width: 6, height: 6, borderRadius: 3 },
});

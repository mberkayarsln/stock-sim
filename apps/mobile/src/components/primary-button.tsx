import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

export function PrimaryButton({ label, onPress, disabled, loading, loadingLabel }: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean; loadingLabel?: string }) {
  const theme = useTheme();
  return (
    <Pressable
      style={[styles.button, { backgroundColor: theme.colors.brand, opacity: disabled && !loading ? 0.4 : 1 }]}
      disabled={disabled || loading}
      onPress={onPress}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator color="#FFFFFF" /> : null}
        {loading && !loadingLabel ? null : <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{loading ? loadingLabel : label}</AppText>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});

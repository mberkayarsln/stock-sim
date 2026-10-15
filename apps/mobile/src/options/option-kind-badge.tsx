import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { OptionKind } from '@/api/types';

export function OptionKindBadge({ kind }: { kind: OptionKind }) {
  const { colors: c } = useTheme();
  const call = kind === 'CALL';
  return (
    <View style={[styles.badge, { backgroundColor: call ? c.brand : c.text, borderColor: c.bg }]}>
      <AppText style={[styles.text, { color: call ? '#FFFFFF' : c.bg }]}>{kind}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: -8,
    bottom: -4,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 5,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  text: { fontSize: 9, lineHeight: 11, fontWeight: '700', letterSpacing: 0.2 },
});

import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
}

interface SegmentControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  height?: number;
}

export function SegmentControl<T extends string>({
  options,
  value,
  onChange,
  style,
  height = 52,
}: SegmentControlProps<T>) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.control,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.segment,
              { height, borderRadius: theme.radius.segment },
              selected
                ? [{ backgroundColor: theme.colors.raised }, theme.segmentShadow]
                : null,
            ]}
          >
            <AppText
              variant="bodyMedium"
              style={{ color: selected ? theme.colors.text : theme.colors.muted }}
            >
              {opt.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { StyleProp, StyleSheet, TextInput, TextInputProps, TextStyle } from 'react-native';
import { useTheme } from '@/theme/theme-provider';

interface InputProps extends TextInputProps {
  style?: StyleProp<TextStyle>;
}

export function Input({ style, ...rest }: InputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.colors.muted}
      {...rest}
      style={[
        styles.base,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.control,
          color: theme.colors.text,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
  },
});

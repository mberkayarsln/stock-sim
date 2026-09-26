import { Text, TextProps } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { ColorTokens, tabularNums, typography } from '@/theme/tokens';

type Variant = keyof typeof typography;
type ColorKey = keyof ColorTokens;

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: ColorKey;
  tabular?: boolean;
}

export function AppText({
  variant = 'body',
  color = 'text',
  tabular = false,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  return (
    <Text
      {...rest}
      style={[
        typography[variant],
        { color: theme.colors[color] },
        tabular ? tabularNums : null,
        style,
      ]}
    />
  );
}

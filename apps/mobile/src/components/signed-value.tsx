import { StyleProp, TextStyle } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import {
  direction,
  formatMoney,
  formatPercent,
} from '@/format/money';
import { typography } from '@/theme/tokens';
import { AppText } from './app-text';

type Variant = keyof typeof typography;

interface SignedValueProps {
  value: string | number;
  currency?: string;
  percent?: boolean;
  variant?: Variant;
  style?: StyleProp<TextStyle>;
}

export function SignedValue({
  value,
  currency,
  percent = false,
  variant = 'bodyMedium',
  style,
}: SignedValueProps) {
  const theme = useTheme();
  const dir = direction(value);
  const color =
    dir === 'up'
      ? theme.colors.up
      : dir === 'down'
        ? theme.colors.down
        : theme.colors.muted;

  const text = percent
    ? formatPercent(value, { signed: true })
    : currency
      ? formatMoney(value, currency, { signed: true })
      : String(value);

  return (
    <AppText
      variant={variant}
      tabular
      style={[{ color }, style]}
    >
      {text}
    </AppText>
  );
}

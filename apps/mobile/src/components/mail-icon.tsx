import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';

export function MailIcon({ size = 72 }: { size?: number }) {
  const { colors: c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72">
      <Circle cx={36} cy={36} r={34} fill={c.surface} />
      <Rect x={16} y={23} width={40} height={28} rx={6} fill={c.bg} stroke={c.text} strokeWidth={2.25} />
      <Path d="M18 26 L36 39 L54 26" fill="none" stroke={c.text} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={53} cy={24} r={5} fill={c.brand} />
    </Svg>
  );
}

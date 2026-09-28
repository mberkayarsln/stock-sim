import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Polygon, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { currencySymbol } from '@/format/money';
import { AppText } from './app-text';

const STRIPE = 36 / 13;

function starPoints(cx: number, cy: number, outer: number): string {
  const inner = outer * 0.4;
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return points.join(' ');
}

function UsFlag() {
  return (
    <>
      <Rect x={0} y={0} width={36} height={36} fill="#FFFFFF" />
      {Array.from({ length: 7 }).map((_, i) => (
        <Rect key={i} x={0} y={i * 2 * STRIPE} width={36} height={STRIPE} fill="#B22234" />
      ))}
      <Rect x={0} y={0} width={17} height={STRIPE * 7} fill="#3C3B6E" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <Circle key={`${row}-${col}`} cx={4 + col * 4.5} cy={4 + row * 5.5} r={1} fill="#FFFFFF" />
        )),
      )}
    </>
  );
}

function TrFlag() {
  return (
    <>
      <Rect x={0} y={0} width={36} height={36} fill="#E30A17" />
      <Circle cx={15} cy={18} r={8.5} fill="#FFFFFF" />
      <Circle cx={17.2} cy={18} r={6.8} fill="#E30A17" />
      <Polygon points={starPoints(24.6, 18, 3.6)} fill="#FFFFFF" />
    </>
  );
}

function EuFlag() {
  return (
    <>
      <Rect x={0} y={0} width={36} height={36} fill="#003399" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (Math.PI * 2 * i) / 12;
        return <Polygon key={i} points={starPoints(18 + 9.5 * Math.cos(a), 18 + 9.5 * Math.sin(a), 1.9)} fill="#FFCC00" />;
      })}
    </>
  );
}

const FLAGS: Record<string, () => React.JSX.Element> = {
  USD: UsFlag,
  TRY: TrFlag,
  EUR: EuFlag,
};

export function CurrencyFlag({ currency, size = 36 }: { currency: string; size?: number }) {
  const theme = useTheme();
  const c = theme.colors;
  const Flag = FLAGS[currency];

  if (!Flag) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
        <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{currencySymbol(currency)}</AppText>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox="0 0 36 36">
        <Defs>
          <ClipPath id={`flag-${currency}`}>
            <Circle cx={18} cy={18} r={18} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#flag-${currency})`}>
          <Flag />
        </G>
      </Svg>
    </View>
  );
}

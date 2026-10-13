import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function Trophy({ size = 88 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" fill="none">
      <Path d="M14 22l1.6 3.4L19 27l-3.4 1.6L14 32l-1.6-3.4L9 27l3.4-1.6L14 22z" fill="#FFFFFF" opacity={0.7} />
      <Path d="M82 10l1.2 2.8L86 14l-2.8 1.2L82 18l-1.2-2.8L78 14l2.8-1.2L82 10z" fill="#FFFFFF" opacity={0.8} />
      <Circle cx={80} cy={44} r={2.5} fill="#FFE08A" />
      <Circle cx={18} cy={52} r={2} fill="#FFFFFF" opacity={0.6} />
      <Path d="M30 28h-8c-3 0-4.6 2.8-3.8 5.8C20 41 25 47 32 48" stroke="#F5C542" strokeWidth={6} strokeLinecap="round" />
      <Path d="M66 28h8c3 0 4.6 2.8 3.8 5.8C76 41 71 47 64 48" stroke="#F5C542" strokeWidth={6} strokeLinecap="round" />
      <Path d="M28 18h40v22c0 12-9 21-20 21s-20-9-20-21V18z" fill="#F5C542" />
      <Path d="M34 22h6v18c0 6 1.8 10.4 5 13.6C38.8 52 34 46.6 34 40V22z" fill="#FFE08A" />
      <Path d="M48 28l2.6 5.4 5.9.8-4.3 4.1 1 5.9L48 41.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L48 28z" fill="#FFFFFF" />
      <Rect x={43} y={60} width={10} height={10} fill="#E0A82E" />
      <Rect x={34} y={69} width={28} height={8} rx={3} fill="#F5C542" />
      <Rect x={28} y={77} width={40} height={9} rx={3.5} fill="#0B6E60" />
    </Svg>
  );
}

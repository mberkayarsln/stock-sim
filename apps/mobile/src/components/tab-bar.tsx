import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { TourTarget } from '@/tour/tour-target';
import { TourTargetId } from '@/tour/steps';

const TOUR_TABS: Record<string, TourTargetId> = {
  discover: 'tab.discover',
  learn: 'tab.learn',
  orders: 'tab.orders',
};

const LABELS: Record<string, string> = {
  home: 'Ana sayfa',
  discover: 'Keşfet',
  learn: 'Öğren',
  orders: 'Emirler',
  profile: 'Profil',
};

function Icon({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none' as const };
  if (name === 'home') {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Path d="M3 9l7-6 7 6v8H3z" {...p} strokeLinejoin="round" />
      </Svg>
    );
  }
  if (name === 'discover') {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Circle cx={9} cy={9} r={6} {...p} />
        <Line x1={13.5} y1={13.5} x2={17} y2={17} {...p} />
      </Svg>
    );
  }
  if (name === 'learn') {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Path d="M2.5 4.5c2.5-1 5-1 7.5.5v11c-2.5-1.5-5-1.5-7.5-.5z" {...p} strokeLinejoin="round" />
        <Path d="M17.5 4.5c-2.5-1-5-1-7.5.5v11c2.5-1.5 5-1.5 7.5-.5z" {...p} strokeLinejoin="round" />
      </Svg>
    );
  }
  if (name === 'orders') {
    return (
      <Svg width={20} height={20} viewBox="0 0 20 20">
        <Rect x={4} y={3} width={12} height={14} rx={2} {...p} />
        <Line x1={7} y1={8} x2={13} y2={8} {...p} />
        <Line x1={7} y1={12} x2={11} y2={12} {...p} />
      </Svg>
    );
  }
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <Circle cx={10} cy={7} r={3.5} {...p} />
      <Path d="M3.5 17c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" {...p} />
    </Svg>
  );
}

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.bg,
          borderTopColor: theme.colors.border,
          paddingBottom: insets.bottom,
          height: 78 + insets.bottom,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const color = focused ? theme.colors.brand : theme.colors.muted;
        return (
          <TourTarget key={route.key} id={TOUR_TABS[route.name]} style={styles.tab}>
          <Pressable
            style={styles.tabButton}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
          >
            <Icon name={route.name} color={color} />
            <AppText variant="micro" style={{ color }}>
              {LABELS[route.name] ?? route.name}
            </AppText>
          </Pressable>
          </TourTarget>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8 },
  tab: { flex: 1 },
  tabButton: { flex: 1, alignItems: 'center', gap: 4 },
});

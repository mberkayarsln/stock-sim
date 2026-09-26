import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

const LABELS: Record<string, string> = {
  watchlist: 'Takip',
  portfolio: 'Portföy',
  orders: 'Emirler',
  profile: 'Profil',
};

function Icon({ name, color }: { name: string; color: string }) {
  if (name === 'watchlist') {
    return (
      <View style={{ width: 18, height: 14, justifyContent: 'space-between' }}>
        <View style={{ height: 2, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ height: 2, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ height: 2, backgroundColor: color, borderRadius: 1 }} />
      </View>
    );
  }
  if (name === 'portfolio') {
    return (
      <View
        style={{ width: 14, height: 14, borderWidth: 2, borderColor: color, borderRadius: 7 }}
      />
    );
  }
  if (name === 'orders') {
    return (
      <View
        style={{ width: 14, height: 14, borderWidth: 2, borderColor: color, borderRadius: 4 }}
      />
    );
  }
  return (
    <View
      style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: color, opacity: 0.85 }}
    />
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
          <Pressable
            key={route.key}
            style={styles.tab}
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
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 6 },
});

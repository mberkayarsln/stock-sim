import { useEffect, useState } from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { env } from '@/config/env';
import { AppText } from './app-text';

interface StockLogoProps {
  symbol: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function StockLogo({ symbol, size = 40, style }: StockLogoProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [symbol]);

  const frame = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  };

  if (failed) {
    return (
      <View style={[frame, { backgroundColor: c.surface }, style]}>
        <AppText style={{ fontSize: Math.max(9, size * 0.27), fontWeight: '600', color: c.muted }}>
          {symbol.slice(0, 4)}
        </AppText>
      </View>
    );
  }

  return (
    <View style={[frame, { backgroundColor: '#FFFFFF' }, style]}>
      <Image
        source={{ uri: `${env.apiUrl}/market/logos/${encodeURIComponent(symbol)}` }}
        style={{ width: size * 0.72, height: size * 0.72 }}
        resizeMode="contain"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

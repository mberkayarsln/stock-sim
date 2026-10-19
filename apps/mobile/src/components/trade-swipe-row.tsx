import { ReactNode, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

interface TradeSwipeRowProps {
  enabled: boolean;
  onBuy: () => void;
  onSell: () => void;
  onOpen: (row: Swipeable) => void;
  children: ReactNode;
}

export function TradeSwipeRow({ enabled, onBuy, onSell, onOpen, children }: TradeSwipeRowProps) {
  const c = useTheme().colors;
  const { t } = useTranslation();
  const swipeable = useRef<Swipeable>(null);

  const run = (action: () => void) => () => {
    swipeable.current?.close();
    action();
  };

  return (
    <Swipeable
      ref={swipeable}
      enabled={enabled}
      overshootRight={false}
      onSwipeableWillOpen={() => swipeable.current && onOpen(swipeable.current)}
      renderRightActions={() => (
        <>
          <Pressable onPress={run(onSell)} style={[styles.action, { backgroundColor: c.surface }]} accessibilityRole="button">
            <AppText variant="bodyMedium" style={{ fontWeight: '600' }}>{t('common.sell')}</AppText>
          </Pressable>
          <Pressable onPress={run(onBuy)} style={[styles.action, { backgroundColor: c.brand }]} accessibilityRole="button">
            <AppText variant="bodyMedium" style={{ color: '#FFFFFF', fontWeight: '600' }}>{t('common.buy')}</AppText>
          </Pressable>
        </>
      )}
    >
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  action: { width: 80, alignItems: 'center', justifyContent: 'center' },
});

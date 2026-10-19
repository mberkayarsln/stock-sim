import { ReactNode, useCallback, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

export interface SwipeRows {
  open: (row: Swipeable) => void;
  touch: (row: Swipeable | null) => void;
  closeUnlessTouched: () => void;
  close: () => void;
}

export function useSwipeRows(): SwipeRows {
  const opened = useRef<Swipeable | null>(null);
  const touched = useRef<Swipeable | null>(null);

  const close = useCallback(() => {
    opened.current?.close();
    opened.current = null;
  }, []);

  useFocusEffect(useCallback(() => close, [close]));

  return {
    open: (row) => {
      if (opened.current && opened.current !== row) opened.current.close();
      opened.current = row;
    },
    touch: (row) => {
      touched.current = row;
    },
    closeUnlessTouched: () => {
      if (opened.current && opened.current !== touched.current) close();
      touched.current = null;
    },
    close,
  };
}

interface TradeSwipeRowProps {
  enabled: boolean;
  rows: SwipeRows;
  onBuy: () => void;
  onSell: () => void;
  children: ReactNode;
}

export function TradeSwipeRow({ enabled, rows, onBuy, onSell, children }: TradeSwipeRowProps) {
  const c = useTheme().colors;
  const { t } = useTranslation();
  const swipeable = useRef<Swipeable>(null);

  const run = (action: () => void) => () => {
    swipeable.current?.close();
    action();
  };

  return (
    <View onTouchStart={() => rows.touch(swipeable.current)}>
    <Swipeable
      ref={swipeable}
      enabled={enabled}
      overshootRight={false}
      onSwipeableOpenStartDrag={() => swipeable.current && rows.open(swipeable.current)}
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
    </View>
  );
}

const styles = StyleSheet.create({
  action: { width: 80, alignItems: 'center', justifyContent: 'center' },
});

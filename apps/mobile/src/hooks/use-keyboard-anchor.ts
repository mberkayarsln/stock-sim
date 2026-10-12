import { useCallback, useEffect, useRef } from 'react';
import { Keyboard, LayoutChangeEvent, ScrollView } from 'react-native';

const TOP_GAP = 16;

export function useKeyboardAnchor() {
  const scrollRef = useRef<ScrollView>(null);
  const anchorY = useRef(0);

  const onAnchorLayout = useCallback((event: LayoutChangeEvent) => {
    anchorY.current = event.nativeEvent.layout.y;
  }, []);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      scrollRef.current?.scrollTo({ y: Math.max(anchorY.current - TOP_GAP, 0), animated: true });
    });
    return () => sub.remove();
  }, []);

  return { scrollRef, onAnchorLayout };
}

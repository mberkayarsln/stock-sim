import { RefObject, useEffect } from 'react';
import { useNavigation } from 'expo-router';

interface Focusable {
  focus: () => void;
}

type TransitionEndListener = (event: { data?: { closing?: boolean } }) => void;
type NavigationWithTransitions = { addListener: (event: 'transitionEnd', listener: TransitionEndListener) => () => void };

export function useFocusAfterTransition(ref: RefObject<Focusable | null>, enabled = true) {
  const navigation = useNavigation() as unknown as NavigationWithTransitions;
  useEffect(() => {
    if (!enabled) return;
    return navigation.addListener('transitionEnd', (event) => {
      if (!event.data?.closing) ref.current?.focus();
    });
  }, [navigation, ref, enabled]);
}

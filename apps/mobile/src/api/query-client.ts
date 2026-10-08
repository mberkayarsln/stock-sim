import { AppState } from 'react-native';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { i18n } from '@/i18n';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      retry: (count, error) => !/^4\d\d /.test(error.message) && count < 1,
      refetchOnWindowFocus: false,
    },
  },
});

focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

i18n.on('languageChanged', () => {
  queryClient.invalidateQueries();
});

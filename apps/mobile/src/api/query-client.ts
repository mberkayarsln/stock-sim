import { QueryClient } from '@tanstack/react-query';
import { i18n } from '@/i18n';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

i18n.on('languageChanged', () => {
  queryClient.invalidateQueries();
});

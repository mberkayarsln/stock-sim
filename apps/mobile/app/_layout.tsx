import 'react-native-gesture-handler';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/theme/theme-provider';
import { ToastProvider } from '@/components/toast';
import { AuthProvider } from '@/auth/auth-provider';
import { SocketProvider } from '@/ws/socket';
import { queryClient } from '@/api/query-client';
import { restoreLanguage } from '@/i18n';

restoreLanguage();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <QueryClientProvider client={queryClient}>
                <SocketProvider>
                  <StatusBar style="auto" />
                  <Stack screenOptions={{ headerShown: false }} />
                </SocketProvider>
              </QueryClientProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

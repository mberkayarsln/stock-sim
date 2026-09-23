import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/auth/auth-provider';

export default function AuthLayout() {
  const { session, loading } = useAuth();

  if (!loading && session) {
    return <Redirect href="/(app)/(tabs)/watchlist" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

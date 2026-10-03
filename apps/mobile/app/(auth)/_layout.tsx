import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/auth/auth-provider';
import { useRecoveryFlow } from '@/auth/recovery-flow';

export default function AuthLayout() {
  const { session, loading } = useAuth();
  const recovering = useRecoveryFlow((s) => s.active);

  if (!loading && session && !recovering) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

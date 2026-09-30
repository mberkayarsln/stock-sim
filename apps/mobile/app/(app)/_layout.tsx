import { useEffect, useState } from 'react';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/auth/auth-provider';
import { Onboarding } from '@/onboarding/onboarding';
import { TaskCompleteModal } from '@/guide/task-complete-modal';
import { GuideTouchBoundary } from '@/guide/guide-target';

const onboardingKey = (userId: string) => `onboarding_done:${userId}`;

export default function AppLayout() {
  const { session, loading } = useAuth();
  const userId = session?.user.id;
  const [checked, setChecked] = useState<{ userId: string; done: boolean } | null>(null);
  const onboarding = !userId || checked?.userId !== userId ? 'loading' : checked.done ? 'done' : 'show';

  useEffect(() => {
    if (!userId) return;
    AsyncStorage.getItem(onboardingKey(userId))
      .then((v) => setChecked({ userId, done: !!v }))
      .catch(() => setChecked({ userId, done: false }));
  }, [userId]);

  if (loading || (session && onboarding === 'loading')) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (onboarding === 'show') {
    return (
      <Onboarding
        onDone={() => {
          if (!userId) return;
          AsyncStorage.setItem(onboardingKey(userId), '1').catch(() => undefined);
          setChecked({ userId, done: true });
        }}
      />
    );
  }

  return (
    <GuideTouchBoundary>
    <TaskCompleteModal />
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="watchlist" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="instrument/[id]" />
      <Stack.Screen name="lesson/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="badges" />
      <Stack.Screen name="search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="order/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" />
      <Stack.Screen name="personal-info" />
      <Stack.Screen name="security" />
      <Stack.Screen name="help" />
      <Stack.Screen name="legal" />
    </Stack>
    </GuideTouchBoundary>
  );
}

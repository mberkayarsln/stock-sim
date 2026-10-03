import { useEffect, useRef, useState } from 'react';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { Onboarding } from '@/onboarding/onboarding';
import { TaskCompleteModal } from '@/guide/task-complete-modal';
import { GuideTouchBoundary } from '@/guide/guide-target';
import { useTaskGuide } from '@/guide/task-guide';
import { TourOverlay } from '@/tour/tour-overlay';
import { isTourDone, useTour } from '@/tour/tour-store';
import { isFirstRunDone, markFirstRunDone } from '@/onboarding/first-run';

export default function AppLayout() {
  const { session, loading } = useAuth();
  const userId = session?.user.id;
  const [checked, setChecked] = useState<{ userId: string; done: boolean } | null>(null);
  const onboarding = !userId || checked?.userId !== userId ? 'loading' : checked.done ? 'done' : 'show';

  useEffect(() => {
    if (!userId) return;
    let active = true;
    isFirstRunDone('onboarding', userId).then((done) => {
      if (active) setChecked({ userId, done });
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const tourChecked = useRef<string | null>(null);
  useEffect(() => {
    if (onboarding !== 'done' || !userId || tourChecked.current === userId) return;
    tourChecked.current = userId;
    let timer: ReturnType<typeof setTimeout> | undefined;
    isTourDone(userId).then((done) => {
      if (done || useTaskGuide.getState().active) return;
      timer = setTimeout(() => useTour.getState().start(userId), 700);
    });
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [onboarding, userId]);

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
          markFirstRunDone('onboarding', userId);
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
      <Stack.Screen name="search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="order/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" />
      <Stack.Screen name="personal-info" />
      <Stack.Screen name="security" />
      <Stack.Screen name="help" />
      <Stack.Screen name="legal" />
    </Stack>
    <TourOverlay />
    </GuideTouchBoundary>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Redirect, router, Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { Onboarding } from '@/onboarding/onboarding';
import { TaskCompleteModal } from '@/guide/task-complete-modal';
import { FirstTradeSheet } from '@/celebrations/first-trade-sheet';
import { GuideTouchBoundary } from '@/guide/guide-target';
import { useTaskGuide } from '@/guide/task-guide';
import { TourOverlay } from '@/tour/tour-overlay';
import { isTourDone, useTour } from '@/tour/tour-store';
import { isFirstRunDone, markFirstRunDone } from '@/onboarding/first-run';
import { pushTarget, registerForPush } from '@/notifications/push';
import { useLanguage } from '@/i18n';
import { identifyPurchaser } from '@/pro/purchases';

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

  useEffect(() => {
    identifyPurchaser(userId ?? null).catch(() => undefined);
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

  const tourActive = useTour((s) => s.active);
  const language = useLanguage((s) => s.language);
  const pushRegistered = useRef<string | null>(null);
  useEffect(() => {
    const key = `${userId}:${language}`;
    if (onboarding !== 'done' || !userId || tourActive || pushRegistered.current === key) return;
    const timer = setTimeout(() => {
      pushRegistered.current = key;
      registerForPush().catch(() => undefined);
    }, 1500);
    return () => clearTimeout(timer);
  }, [onboarding, userId, tourActive, language]);

  const lastResponse = Notifications.useLastNotificationResponse();
  const handledResponse = useRef<string | null>(null);
  useEffect(() => {
    if (!lastResponse || onboarding !== 'done') return;
    const id = lastResponse.notification.request.identifier;
    if (handledResponse.current === id) return;
    handledResponse.current = id;
    const target = pushTarget(lastResponse.notification.request.content.data);
    if (target?.type === 'order') router.push('/(app)/notifications');
    if (target?.type === 'leaderboard') router.push('/(app)/leaderboard');
    if (target?.type === 'priceAlert') router.push(`/(app)/instrument/${target.instrumentId}?symbol=${target.symbol}`);
  }, [lastResponse, onboarding]);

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
    {userId ? <FirstTradeSheet userId={userId} /> : null}
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="watchlist" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="instrument/[id]" />
      <Stack.Screen name="lesson/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="order/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="alert/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" />
      <Stack.Screen name="personal-info" />
      <Stack.Screen name="security" />
      <Stack.Screen name="help" />
      <Stack.Screen name="leaderboard" />
      <Stack.Screen name="nickname" />
      <Stack.Screen name="create-account" options={{ presentation: 'modal' }} />
      <Stack.Screen name="options/[symbol]" />
      <Stack.Screen name="options/contract/[occ]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="pro" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="pro-lock" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      <Stack.Screen name="pro-account" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      <Stack.Screen name="reset-portfolio" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      <Stack.Screen name="pro-welcome" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="subscription" />
    </Stack>
    <TourOverlay />
    </GuideTouchBoundary>
  );
}

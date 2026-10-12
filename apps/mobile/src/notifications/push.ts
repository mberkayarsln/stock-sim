import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '@/api/client';

const TOKEN_KEY = 'push_token';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function projectId(): string | undefined {
  return (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId;
}

export async function registerForPush(): Promise<void> {
  const id = projectId();
  if (!Device.isDevice || !id) return;
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  await apiFetch<void>('/notifications/push-token', { method: 'POST', body: JSON.stringify({ token }) });
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function unregisterPush(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
  if (!token) return;
  await apiFetch<void>('/notifications/push-token', { method: 'DELETE', body: JSON.stringify({ token }) }).catch(() => undefined);
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => undefined);
}

export type PushTarget = { type: 'order' } | { type: 'leaderboard' } | { type: 'priceAlert'; instrumentId: string; symbol: string };

export function pushTarget(data: Record<string, unknown> | undefined): PushTarget | null {
  if (data?.type === 'order') return { type: 'order' };
  if (data?.type === 'leaderboard') return { type: 'leaderboard' };
  if (data?.type === 'priceAlert' && typeof data.instrumentId === 'string' && typeof data.symbol === 'string') {
    return { type: 'priceAlert', instrumentId: data.instrumentId, symbol: data.symbol };
  }
  return null;
}

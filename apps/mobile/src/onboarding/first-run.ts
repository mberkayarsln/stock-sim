import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '@/api/client';
import { queryClient } from '@/api/query-client';
import { ProfileView } from '@/api/types';

export type FirstRunStep = 'onboarding' | 'tour';

const localKey = (step: FirstRunStep, userId: string) => `${step === 'onboarding' ? 'onboarding_done' : 'tour_done'}:${userId}`;

const profileFlag = (step: FirstRunStep, profile: ProfileView) => (step === 'onboarding' ? profile.onboardingDone : profile.tourDone);

export async function isFirstRunDone(step: FirstRunStep, userId: string): Promise<boolean> {
  try {
    if (await AsyncStorage.getItem(localKey(step, userId))) return true;
  } catch {
    return true;
  }
  try {
    const profile = await queryClient.fetchQuery({ queryKey: ['profile'], queryFn: () => apiFetch<ProfileView>('/me') });
    if (!profileFlag(step, profile)) return false;
    AsyncStorage.setItem(localKey(step, userId), '1').catch(() => undefined);
    return true;
  } catch {
    return true;
  }
}

export function markFirstRunDone(step: FirstRunStep, userId: string): void {
  AsyncStorage.setItem(localKey(step, userId), '1').catch(() => undefined);
  queryClient.setQueryData<ProfileView>(['profile'], (old) =>
    old ? { ...old, [step === 'onboarding' ? 'onboardingDone' : 'tourDone']: true } : old,
  );
  apiFetch<void>(`/me/${step}-done`, { method: 'POST' }).catch(() => undefined);
}

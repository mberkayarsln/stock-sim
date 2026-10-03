import * as Haptics from 'expo-haptics';

const MIN_GAP_MS = 1200;
let last = 0;

export function successHaptic(): void {
  const now = Date.now();
  if (now - last < MIN_GAP_MS) return;
  last = now;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

export function errorHaptic(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
}

export function scrubHaptic(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}

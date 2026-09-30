import * as Haptics from 'expo-haptics';
import { apiFetch } from '@/api/client';
import { queryClient } from '@/api/query-client';
import { useTaskGuide } from './task-guide';

export function finishActiveGuide(): void {
  const { active, clear, showCompleted } = useTaskGuide.getState();
  if (!active) return;
  apiFetch(`/education/lessons/${active.lessonId}/task-complete`, { method: 'POST' })
    .then(() => queryClient.invalidateQueries({ queryKey: ['education'] }))
    .catch(() => undefined);
  clear();
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  showCompleted({ lessonId: active.lessonId, description: active.description });
}

export function useFinishGuide(): () => void {
  return finishActiveGuide;
}

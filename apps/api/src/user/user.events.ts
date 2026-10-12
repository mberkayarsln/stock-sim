export const USER_DELETED = 'user.deleted';
export const LEADERBOARD_VISIBILITY_CHANGED = 'user.leaderboard-visibility-changed';

export interface UserDeletedEvent {
  userId: string;
}

export const AVATARS = ['bull', 'bear', 'owl', 'turtle', 'fox', 'lion', 'eagle', 'whale', 'rabbit', 'panda'] as const;

export type Avatar = (typeof AVATARS)[number];

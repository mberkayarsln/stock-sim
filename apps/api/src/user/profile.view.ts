export interface ProfileView {
  email: string | null;
  guest: boolean;
  hasPassword: boolean;
  firstName: string | null;
  lastName: string | null;
  onboardingDone: boolean;
  tourDone: boolean;
  notifyOrders: boolean;
  notifyPriceAlerts: boolean;
  showTips: boolean;
  nickname: string | null;
  avatar: string | null;
  leaderboardVisible: boolean;
}

export interface ProfileView {
  email: string;
  firstName: string | null;
  lastName: string | null;
  onboardingDone: boolean;
  tourDone: boolean;
  notifyOrders: boolean;
  notifyPriceAlerts: boolean;
  showTips: boolean;
}

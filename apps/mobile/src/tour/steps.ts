export type TourTargetId = 'equity' | 'cash' | 'tab.discover' | 'tab.learn' | 'tab.orders' | 'bell';

export interface TourStep {
  target: TourTargetId;
  body: 'equity' | 'cash' | 'discover' | 'learn' | 'orders' | 'bell';
}

export const TOUR_STEPS: TourStep[] = [
  { target: 'equity', body: 'equity' },
  { target: 'cash', body: 'cash' },
  { target: 'tab.discover', body: 'discover' },
  { target: 'tab.learn', body: 'learn' },
  { target: 'tab.orders', body: 'orders' },
  { target: 'bell', body: 'bell' },
];

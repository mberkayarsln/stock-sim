export type Currency = 'USD' | 'TRY' | 'EUR';
export type InstrumentType = 'STOCK' | 'ETF' | 'FUND' | 'OPTION';

export type OptionKind = 'CALL' | 'PUT';

export interface OptionTerms {
  underlying: string;
  expiration: string;
  strike: string;
  type: OptionKind;
}

export interface OptionChainRowView {
  symbol: string;
  strike: string;
  bid: string | null;
  ask: string | null;
  mark: string | null;
  last: string | null;
  previousClose: string | null;
  delta: number | null;
  impliedVolatility: number | null;
  quoteAt: string | null;
}

export interface OptionChainView {
  underlying: string;
  expiration: string;
  type: OptionKind;
  underlyingPrice: string | null;
  feed: 'indicative' | 'opra';
  rows: OptionChainRowView[];
}

export interface OptionDetailView extends OptionChainRowView {
  underlying: string;
  expiration: string;
  type: OptionKind;
  multiplier: number;
  bidSize: number | null;
  askSize: number | null;
  high: string | null;
  low: string | null;
  volume: number | null;
  openInterest: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  underlyingPrice: string | null;
  feed: 'indicative' | 'opra';
}

export interface InstrumentView {
  id: string;
  exchange: string;
  symbol: string;
  mic: string;
  type: InstrumentType;
  currency: Currency;
  name: string;
  multiplier?: number;
  option?: OptionTerms | null;
}

export type WatchlistItemView = InstrumentView;

export interface QuoteView {
  symbol: string;
  price: string;
  at: string;
}

export interface CandleView {
  t: string;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type TimeInForce = 'DAY' | 'GTC';
export type OrderStatus = 'NEW' | 'PENDING' | 'FILLED' | 'REJECTED' | 'CANCELLED';

export interface OrderView {
  id: string;
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  instrumentType?: InstrumentType;
  multiplier?: number;
  option?: OptionTerms | null;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  limitPrice: string | null;
  status: OrderStatus;
  filledPrice: string | null;
  filledQuantity: string | null;
  commission: string | null;
  realizedPnl: string | null;
  rejectReason: string | null;
  createdAt: string;
  filledAt: string | null;
  cancelledAt: string | null;
}

export interface PlaceOrderInput {
  instrumentId: string;
  side: OrderSide;
  type: OrderType;
  timeInForce: TimeInForce;
  quantity: string;
  limitPrice?: string;
}

export interface CurrencyBucket {
  currency: Currency;
  cash: string;
  reserved: string;
  positionsValue: string;
  equity: string;
  unrealizedPnl: string;
}

export interface PortfolioSummary {
  byCurrency: CurrencyBucket[];
}

export interface PositionView {
  instrumentId: string;
  symbol: string;
  exchange: string;
  currency: Currency;
  quantity: string;
  available?: string;
  avgCost: string;
  price: string | null;
  marketValue: string | null;
  unrealizedPnl: string | null;
  instrumentType?: InstrumentType;
  multiplier?: number;
  option?: OptionTerms | null;
}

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
  leaderboardVisible: boolean;
  avatar: string | null;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  notifyOrders?: boolean;
  notifyPriceAlerts?: boolean;
  showTips?: boolean;
  nickname?: string | null;
  leaderboardVisible?: boolean;
  avatar?: string | null;
}

export type LeaderboardPeriodParam = 'week' | 'month' | 'year';

export interface LeaderboardMe {
  rank: number;
  returnPct: string;
  profit: string;
}

export interface LeaderboardRow extends LeaderboardMe {
  name: string;
  avatar: string | null;
  me: boolean;
}

export interface LeaderboardView {
  period: 'WEEK' | 'MONTH' | 'YEAR';
  key: string;
  startsAt: string;
  endsAt: string;
  nextStartsAt: string;
  started: boolean;
  ended: boolean;
  updatedAt: string | null;
  total: number;
  eligible: boolean;
  visible: boolean;
  guest: boolean;
  me: LeaderboardMe | null;
  rows: LeaderboardRow[];
}

export interface EquityBaselines {
  start: string;
  day: string;
  week: string;
  month: string;
}

export interface LeaderboardSummary {
  eligible: boolean;
  visible: boolean;
  guest: boolean;
  total: number;
  me: LeaderboardMe | null;
}

export interface LessonVisualSpec {
  type: string;
  params?: Record<string, unknown>;
}

export interface LessonCard {
  title: string;
  body: string;
  visual?: LessonVisualSpec;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface LessonTask {
  type: string;
  description: string;
  target: string;
  params?: { side?: 'BUY' | 'SELL'; orderType?: 'MARKET' | 'LIMIT'; count?: number };
}

export interface LessonListItem {
  id: string;
  code: string;
  title: string;
  duration: number;
  completed: boolean;
  hasTask: boolean;
  taskCompleted: boolean;
  locked: boolean;
  pro?: boolean;
  current: boolean;
}

export interface LevelView {
  n: number;
  title: string;
  sub: string;
  soon: boolean;
  locked: boolean;
  pro?: boolean;
  lessonCount: number;
  completedCount: number;
  lessons: LessonListItem[];
}

export interface ContinueView {
  lessonId: string;
  levelTitle: string;
  code: string;
  title: string;
  goal: string;
  steps: number;
  pro?: boolean;
}

export type ProgramDayState = 'done' | 'today' | 'tomorrow' | 'locked';

export interface ProgramView {
  streak: number;
  done: number;
  finished: boolean;
  next: { day: number; available: boolean; unlocksAt: string | null } | null;
  days: { day: number; state: ProgramDayState }[];
  missed: boolean;
}

export interface EducationOverview {
  program: ProgramView;
  completedCount: number;
  totalCount: number;
  continue: ContinueView | null;
  levels: LevelView[];
}

export interface LessonDetail {
  id: string;
  code: string;
  levelTitle: string;
  title: string;
  goal: string;
  duration: number;
  cards: LessonCard[];
  quiz: QuizQuestion[];
  task: LessonTask | null;
  completed: boolean;
  taskCompleted: boolean;
}

export type NotificationKind = 'order' | 'alert' | 'expired' | 'info' | 'leaderboard';

export interface NotificationView {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  orderId: string | null;
  leaderboard: { key: string; rank: number; returnPct: string } | null;
  priceDirection: 'up' | 'down' | null;
  createdAt: string;
}

export interface MarketStatus {
  open: boolean;
  nextOpen: string;
}

export interface InsightView {
  symbol: string;
  source: 'rules' | 'ai';
  generatedAt: string;
  summary: string;
  points: { label: string; text: string }[];
  relatedLesson: { id: string; code: string; title: string; locked: boolean } | null;
}

export type AlertDirection = 'ABOVE' | 'BELOW';

export interface PriceAlertView {
  id: string;
  instrumentId: string;
  direction: AlertDirection;
  targetPrice: string;
  createdAt: string;
}

export interface TipView {
  id: string;
  title: string;
  body: string;
}

export type ProFeature = 'OPTIONS' | 'AI' | 'ALERTS' | 'LESSONS' | 'RESET';

export type ProPlan = 'monthly' | 'yearly' | 'manual';

export interface ProStatus {
  active: boolean;
  plan: ProPlan | null;
  trial: boolean;
  willRenew: boolean;
  expiresAt: string | null;
}

export interface Quota {
  used: number;
  limit: number | null;
}

export interface EntitlementsView {
  pro: ProStatus;
  limited: boolean;
  options: Quota;
  insights: Quota;
  alerts: Quota;
  freeLessonLevels: number | null;
}

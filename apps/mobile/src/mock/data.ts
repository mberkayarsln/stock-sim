import type { Timeframe } from '@/format/timeframe';
import type { CandleView } from '@/api/types';

export interface MockStock {
  id: string;
  sym: string;
  name: string;
  price: number;
  changePct: number;
  currency: string;
}

export const CURRENCY = '₺';

export const stocks: MockStock[] = [
  { id: 'thyao', sym: 'THYAO', name: 'Türk Hava Yolları', price: 312.5, changePct: 1.38, currency: 'TRY' },
  { id: 'garan', sym: 'GARAN', name: 'Garanti BBVA', price: 128.7, changePct: -0.62, currency: 'TRY' },
  { id: 'asels', sym: 'ASELS', name: 'Aselsan', price: 84.15, changePct: 2.05, currency: 'TRY' },
  { id: 'sise', sym: 'SISE', name: 'Şişecam', price: 42.86, changePct: 0.0, currency: 'TRY' },
  { id: 'krdmd', sym: 'KRDMD', name: 'Kardemir', price: 27.34, changePct: -1.44, currency: 'TRY' },
  { id: 'eregl', sym: 'EREGL', name: 'Ereğli Demir Çelik', price: 51.2, changePct: 0.88, currency: 'TRY' },
  { id: 'froto', sym: 'FROTO', name: 'Ford Otosan', price: 1094.0, changePct: 1.72, currency: 'TRY' },
  { id: 'tuprs', sym: 'TUPRS', name: 'Tüpraş', price: 178.9, changePct: -0.35, currency: 'TRY' },
];

export function stockById(id: string): MockStock | undefined {
  return stocks.find((s) => s.id === id);
}

export interface MockPosition {
  id: string;
  sym: string;
  name: string;
  qty: number;
  avgCost: number;
  price: number;
}

export const positions: MockPosition[] = [
  { id: 'thyao', sym: 'THYAO', name: 'Türk Hava Yolları', qty: 120, avgCost: 286.4, price: 312.5 },
  { id: 'asels', sym: 'ASELS', name: 'Aselsan', qty: 300, avgCost: 79.2, price: 84.15 },
  { id: 'froto', sym: 'FROTO', name: 'Ford Otosan', qty: 8, avgCost: 1040.0, price: 1094.0 },
];

export const watchlistIds = ['thyao', 'garan', 'asels', 'sise', 'krdmd', 'eregl'];

export interface MockOrder {
  id: string;
  sym: string;
  side: 'BUY' | 'SELL';
  type: 'MARKET' | 'LIMIT';
  qty: number;
  price: number;
  status: 'PENDING' | 'FILLED' | 'REJECTED' | 'CANCELLED';
  time: string;
  realizedPnl?: number;
}

export const orders: MockOrder[] = [
  { id: 'o1', sym: 'GARAN', side: 'BUY', type: 'LIMIT', qty: 50, price: 126.0, status: 'PENDING', time: '27.09 11:20' },
  { id: 'o2', sym: 'SISE', side: 'SELL', type: 'LIMIT', qty: 100, price: 44.0, status: 'PENDING', time: '27.09 10:05' },
  { id: 'o3', sym: 'THYAO', side: 'BUY', type: 'MARKET', qty: 40, price: 308.2, status: 'FILLED', time: '26.09 15:42' },
  { id: 'o4', sym: 'ASELS', side: 'SELL', type: 'MARKET', qty: 60, price: 83.6, status: 'FILLED', time: '26.09 14:10', realizedPnl: 264.0 },
  { id: 'o5', sym: 'KRDMD', side: 'BUY', type: 'LIMIT', qty: 200, price: 25.0, status: 'CANCELLED', time: '25.09 16:00' },
];

export interface MockIndex {
  name: string;
  val: string;
  changePct: number;
}

export const indices: MockIndex[] = [
  { name: 'BIST 100', val: '9.842', changePct: 0.74 },
  { name: 'BIST 30', val: '10.715', changePct: 0.91 },
  { name: 'USD/TRY', val: '34,18', changePct: -0.12 },
  { name: 'EUR/TRY', val: '37,02', changePct: 0.08 },
  { name: 'Gram Altın', val: '2.945', changePct: 0.45 },
];

export const user = {
  name: 'Ece',
  fullName: 'Ece Yılmaz',
  initials: 'EY',
  email: 'ece.yilmaz@gmail.com',
  firstName: 'Ece',
  lastName: 'Yılmaz',
  phone: '+90 532 000 00 00',
  birthDate: '1998-04-12',
};

export type NotificationKind = 'order' | 'alert' | 'expired' | 'info';

export interface MockNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  time: string;
  group: string;
  unread: boolean;
}

export const notifications: MockNotification[] = [
  { id: 'n1', kind: 'order', title: 'THYAO alışı gerçekleşti', body: '40 adet · ₺308,20', time: '14:05', group: 'Bugün', unread: true },
  { id: 'n2', kind: 'alert', title: 'ASELS hedefe ulaştı', body: '₺84,00 üzerine çıktı', time: '11:20', group: 'Bugün', unread: true },
  { id: 'n3', kind: 'expired', title: 'KRDMD limit emri iptal edildi', body: '200 adet · ₺25,00', time: '09:40', group: 'Bugün', unread: false },
  { id: 'n4', kind: 'info', title: 'BIST 100 günü yükselişte kapattı', body: '%0,74 · 9.842', time: 'Dün 18:10', group: 'Daha önce', unread: false },
  { id: 'n5', kind: 'order', title: 'ASELS satışı gerçekleşti', body: '60 adet · ₺83,60', time: 'Dün 14:10', group: 'Daha önce', unread: false },
];

export interface LinkedAccount {
  id: string;
  name: string;
  sub: string;
  connected: boolean;
}

export const linkedAccounts: LinkedAccount[] = [
  { id: 'google', name: 'Google', sub: 'ece.yilmaz@gmail.com', connected: true },
  { id: 'apple', name: 'Apple', sub: 'Bağlı değil', connected: false },
];

export interface LoginSession {
  id: string;
  device: string;
  sub: string;
  current: boolean;
}

export const loginSessions: LoginSession[] = [
  { id: 's1', device: 'iPhone 15 · İstanbul', sub: 'Bu cihaz · şimdi aktif', current: true },
  { id: 's2', device: 'MacBook Pro · İstanbul', sub: 'Chrome · 2 saat önce', current: false },
];

export const account = {
  startingCash: 100000,
  startDate: '26 Ağu 2026',
  cashTRY: 42580.4,
};

export interface CurrencyRow {
  code: string;
  sym: string;
  sub: string;
  value: number;
}

export const currencyRows: CurrencyRow[] = [
  { code: 'Türk Lirası', sym: '₺', sub: 'Nakit', value: 42580.4 },
  { code: 'ABD Doları', sym: '$', sub: '1.240,00 $', value: 42403.2 },
  { code: 'Euro', sym: '€', sub: '0,00 €', value: 0 },
];

export function positionQty(id: string): number {
  return positions.find((p) => p.id === id)?.qty ?? 0;
}

const CANDLE_COUNT: Record<Timeframe, number> = {
  '1G': 78,
  '1H': 40,
  '1A': 30,
  '3A': 60,
  '1Y': 52,
  '5Y': 60,
};

const CANDLE_STEP_MS: Record<Timeframe, number> = {
  '1G': 5 * 60 * 1000,
  '1H': 60 * 60 * 1000,
  '1A': 24 * 60 * 60 * 1000,
  '3A': 24 * 60 * 60 * 1000,
  '1Y': 7 * 24 * 60 * 60 * 1000,
  '5Y': 30 * 24 * 60 * 60 * 1000,
};

function seedFrom(text: string): number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function candlesFor(id: string, tf: Timeframe): CandleView[] {
  const stock = stockById(id);
  if (!stock) return [];
  const count = CANDLE_COUNT[tf];
  const step = CANDLE_STEP_MS[tf];
  const rand = mulberry32(seedFrom(id + tf));
  const end = stock.price;
  const vol = end * (tf === '1G' ? 0.004 : tf === '1H' ? 0.008 : 0.02);

  const closes: number[] = new Array(count);
  closes[count - 1] = end;
  for (let i = count - 2; i >= 0; i--) {
    closes[i] = Math.max(0.01, closes[i + 1] - (rand() - 0.5) * 2 * vol);
  }

  const now = Date.now();
  return closes.map((close, i) => {
    const open = i === 0 ? close - (rand() - 0.5) * vol : closes[i - 1];
    const hi = Math.max(open, close) + rand() * vol;
    const lo = Math.min(open, close) - rand() * vol;
    const v = Math.round(50000 + rand() * 450000);
    const t = new Date(now - (count - 1 - i) * step).toISOString();
    return {
      t,
      o: open.toFixed(2),
      h: hi.toFixed(2),
      l: lo.toFixed(2),
      c: close.toFixed(2),
      v: String(v),
    };
  });
}

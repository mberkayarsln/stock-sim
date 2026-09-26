import { readFileSync } from 'fs';

const raw = readFileSync(new URL('../.env', import.meta.url), 'utf8');
const env = Object.fromEntries(
  raw
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')];
    }),
);

const headers = {
  'APCA-API-KEY-ID': env.ALPACA_KEY_ID,
  'APCA-API-SECRET-KEY': env.ALPACA_SECRET_KEY,
};
const dataUrl = env.ALPACA_DATA_URL || 'https://data.alpaca.markets';
const tradingUrl = env.ALPACA_TRADING_URL || 'https://paper-api.alpaca.markets';
const feed = env.ALPACA_FEED || 'sip';

if (!env.ALPACA_KEY_ID || !env.ALPACA_SECRET_KEY) {
  console.log('MISSING ALPACA_KEY_ID / ALPACA_SECRET_KEY in .env');
  process.exit(1);
}

console.log(`\n=== 1) MARKET DATA  feed=${feed}  (${dataUrl}) ===`);
const r1 = await fetch(
  `${dataUrl}/v2/stocks/AAPL/trades/latest?feed=${feed}`,
  { headers },
);
console.log('HTTP', r1.status);
const b1 = await r1.text();
console.log(b1.slice(0, 400));
if (r1.ok) {
  try {
    const t = JSON.parse(b1).trade;
    const ageMin = (Date.now() - new Date(t.t).getTime()) / 60000;
    console.log(`price=${t.p}  timestamp=${t.t}  (~${ageMin.toFixed(1)} dk önce)`);
  } catch {}
}

console.log(`\n=== 1b) DELAYED SIP (historical, end=now-16min) ===`);
const end = new Date(Date.now() - 16 * 60 * 1000).toISOString();
const dUrl = `${dataUrl}/v2/stocks/AAPL/trades?feed=sip&end=${encodeURIComponent(
  end,
)}&limit=1&sort=desc`;
const rd = await fetch(dUrl, { headers });
console.log('HTTP', rd.status);
const bd = await rd.text();
console.log(bd.slice(0, 400));
if (rd.ok) {
  try {
    const t = JSON.parse(bd).trades?.[0];
    if (t) {
      const ageMin = (Date.now() - new Date(t.t).getTime()) / 60000;
      console.log(`price=${t.p}  timestamp=${t.t}  (~${ageMin.toFixed(1)} dk önce)`);
    }
  } catch {}
}

console.log(`\n=== 2) ASSETS  (${tradingUrl}) ===`);
const r2 = await fetch(
  `${tradingUrl}/v2/assets?status=active&asset_class=us_equity`,
  { headers },
);
console.log('HTTP', r2.status);
if (r2.ok) {
  const a = JSON.parse(await r2.text());
  console.log('asset count:', a.length);
  console.log('ilk:', a[0]?.symbol, a[0]?.exchange, a[0]?.name);
} else {
  console.log((await r2.text()).slice(0, 400));
}

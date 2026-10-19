import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARK_PATH = 'M348 740H548A114 114 0 0 0 548 512H476A114 114 0 0 1 476 284H590';
const MARK_ARROW = 'M580 196L718 284L580 372Z';

const COPY = {
  en: { title: ['Real market.', 'Virtual money.'], sub: ['US stocks, ETFs and options', 'Real-time prices · $100,000 virtual cash'] },
  tr: { title: ['Gerçek piyasa.', 'Sanal para.'], sub: ['ABD hisseleri, ETF’ler ve opsiyonlar', 'Gerçek zamanlı fiyatlar · $100.000 sanal bakiye'] },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function svg({ title, sub }) {
  const font = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;
  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#00C4A7" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#00C4A7" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#0D1017"/>
  <path d="M720 560 L780 515 L840 530 L900 455 L960 472 L1020 385 L1080 402 L1140 300 L1200 262 L1200 630 L720 630 Z" fill="url(#fade)"/>
  <path d="M720 560 L780 515 L840 530 L900 455 L960 472 L1020 385 L1080 402 L1140 300 L1200 262" fill="none" stroke="#00C4A7" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
  <g transform="translate(80 80) scale(0.09375)">
    <rect width="1024" height="1024" rx="230" fill="#161B24"/>
    <g transform="translate(0 23)">
      <path d="${MARK_PATH}" fill="none" stroke="#00C4A7" stroke-width="112" stroke-linecap="round"/>
      <path d="${MARK_ARROW}" fill="#00C4A7" stroke="#00C4A7" stroke-width="28" stroke-linejoin="round"/>
    </g>
  </g>
  <text x="196" y="143" ${font} font-size="40" font-weight="700" fill="#FFFFFF">Stock Sim</text>
  <text x="80" y="300" ${font} font-size="76" font-weight="700" fill="#FFFFFF" letter-spacing="-1.5">${esc(title[0])}</text>
  <text x="80" y="390" ${font} font-size="76" font-weight="700" fill="#00C4A7" letter-spacing="-1.5">${esc(title[1])}</text>
  <text x="80" y="456" ${font} font-size="26" fill="#9AA4B2">${esc(sub[0])}</text>
  <text x="80" y="492" ${font} font-size="26" fill="#9AA4B2">${esc(sub[1])}</text>
  <text x="80" y="560" ${font} font-size="26" font-weight="600" fill="#FFFFFF">stockmarketsimulator.app</text>
</svg>`;
}

for (const lang of Object.keys(COPY)) {
  await sharp(Buffer.from(svg(COPY[lang]))).png().toFile(join(root, 'public', `og-${lang}.png`));
  console.log(`public/og-${lang}.png`);
}

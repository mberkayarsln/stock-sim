import { GeneratedInsight } from './insight.types';

const EXACT = new Set(['al', 'sat', 'alın', 'satın', 'alınmalı', 'satılmalı', 'almalısın', 'satmalısın']);
const PREFIXES = ['tavsiye', 'öneri', 'öner', 'tahmin', 'hedef', 'yükselecek', 'düşecek', 'kesinlikle', 'garanti'];

export function isSafeInsight(insight: GeneratedInsight): boolean {
  const text = [insight.summary, insight.price, insight.volume].join(' ').toLocaleLowerCase('tr');
  const words = text.split(/[^\p{L}]+/u).filter(Boolean);
  return !words.some((w) => EXACT.has(w) || PREFIXES.some((p) => w.startsWith(p)));
}

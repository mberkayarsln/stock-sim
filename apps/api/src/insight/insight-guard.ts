import { Language } from '../common/i18n/language';
import { GeneratedInsight } from './insight.types';

const EXACT = new Set(['al', 'sat', 'alın', 'satın', 'alınmalı', 'satılmalı', 'almalısın', 'satmalısın', 'almalısınız', 'satmalısınız', 'buy', 'sell', 'hold']);
const PREFIXES = [
  'tavsiye', 'öneri', 'öner', 'tahmin', 'hedef', 'yükselecek', 'düşecek', 'kesinlikle', 'garanti', 'fırsat',
  'recommend', 'advice', 'advis', 'predict', 'forecast', 'target', 'guarantee', 'definitely', 'certainly', 'opportunit',
];

export function isSafeInsight(insight: GeneratedInsight, lang: Language): boolean {
  const text = [insight.summary, insight.price, insight.volume].join(' ').toLocaleLowerCase(lang);
  const words = text.split(/[^\p{L}]+/u).filter(Boolean);
  return !words.some((w) => EXACT.has(w) || PREFIXES.some((p) => w.startsWith(p)));
}

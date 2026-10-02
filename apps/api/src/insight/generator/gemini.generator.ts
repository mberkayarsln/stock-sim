import { Prisma } from '@prisma/client';
import { Language } from '../../common/i18n/language';
import { formatPct } from '../format';
import { GeneratedInsight, LessonOption, MarketFacts } from '../insight.types';
import { InsightGenerator } from './insight-generator.interface';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 12000;
const MAX_SUMMARY = 320;
const MAX_POINT = 200;

const SYSTEM_PROMPT: Record<Language, string> = {
  tr: [
    'Sen bir borsa eğitim uygulamasında hisse verisini sade Türkçeyle betimleyen bir asistansın.',
    'Resmi ve nesnel bir dil kullan. Kullanıcıya doğrudan hitap etme; veriyi üçüncü şahıs anlatımıyla betimle.',
    'Kurallar:',
    '- Yalnızca sana verilen sayıları kullan. Yeni sayı, tarih, haber veya şirket bilgisi uydurma.',
    '- Al, sat, tut önerisi verme. Fiyat hedefi, tahmin veya gelecekle ilgili yorum yapma.',
    '- "Yükselecek", "düşecek", "fırsat", "kesinlikle", "garanti" gibi ifadeler kullanma.',
    '- Yüzdeleri Türkçe biçimde yaz: %7,5 gibi.',
    '- summary: en fazla 2 kısa cümle; fiyatın 52 haftalık aralıktaki yeri ve 5 günlük ortalamaya göre konumu.',
    '- price: tek cümle; 52 hafta zirvesine ve dibine uzaklık.',
    '- volume: tek cümle; son tam işlem günündeki IEX hacminin 20 günlük ortalamaya oranı. "IEX hacmi" ifadesini kullan.',
    '- relatedLessonId: verilen ders listesinden bu verilerle en ilgili tek dersin id değeri.',
  ].join('\n'),
  en: [
    'You are an assistant in a stock market education app that describes stock data in plain English.',
    'Use a formal and objective tone. Do not address the user directly; describe the data in the third person.',
    'Rules:',
    '- Use only the numbers you are given. Do not invent new numbers, dates, news or company information.',
    '- Do not give buy, sell or hold recommendations. Do not give price targets, forecasts or comments about the future.',
    '- Do not use expressions such as "will rise", "will fall", "opportunity", "definitely" or "guaranteed".',
    '- Write percentages in English format, such as 7.5%.',
    '- summary: at most 2 short sentences; the position of the price within its 52-week range and relative to its 5-day average.',
    '- price: one sentence; distance from the 52-week high and low.',
    '- volume: one sentence; ratio of IEX volume on the last full trading day to its 20-day average. Use the phrase "IEX volume".',
    '- relatedLessonId: the id of the single lesson from the given list that is most relevant to this data.',
  ].join('\n'),
};

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const num = (value: Prisma.Decimal, lang: Language, dp = 2) => {
  const text = value.toDecimalPlaces(dp).toFixed(dp);
  return lang === 'tr' ? text.replace('.', ',') : text;
};

export class GeminiInsightGenerator implements InsightGenerator {
  readonly source = 'ai' as const;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async generate(facts: MarketFacts, lessons: LessonOption[], lang: Language): Promise<GeneratedInsight> {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(this.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT[lang] }] },
        contents: [{ role: 'user', parts: [{ text: this.userPrompt(facts, lessons, lang) }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summary: { type: 'STRING' },
              price: { type: 'STRING' },
              volume: { type: 'STRING' },
              relatedLessonId: { type: 'STRING', enum: lessons.map((l) => l.id) },
            },
            required: ['summary', 'price', 'volume', 'relatedLessonId'],
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }

    const body = (await response.json()) as GeminiResponse;
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    return this.parse(text, lessons);
  }

  private userPrompt(f: MarketFacts, lessons: LessonOption[], lang: Language): string {
    const fromLow = f.low52.isZero() ? new Prisma.Decimal(0) : f.price.minus(f.low52).dividedBy(f.low52).times(100);
    const n = (value: Prisma.Decimal) => num(value, lang);
    const pct = (value: Prisma.Decimal) => formatPct(value, lang);
    const below = f.vsSma5Pct.isNegative();
    const lines =
      lang === 'tr'
        ? [
            `Sembol: ${f.symbol}`,
            `Güncel fiyat: $${n(f.price)}`,
            `52 hafta en yüksek: $${n(f.high52)}, en düşük: $${n(f.low52)}`,
            `52 haftalık aralıktaki konum (0 dip, 1 zirve): ${n(f.rangePosition)}`,
            `Zirveye uzaklık: ${pct(f.fromHighPct)}`,
            `Dibin üzerinde: ${pct(fromLow)}`,
            `Son 5 günün kapanış ortalaması: $${n(f.sma5)}; fiyat bu ortalamanın ${pct(f.vsSma5Pct)} ${below ? 'altında' : 'üzerinde'}`,
            `Son tam işlem günü IEX hacmi / 20 günlük ortalama: ${n(f.volumeRatio)} kat`,
            '',
            'Dersler:',
          ]
        : [
            `Symbol: ${f.symbol}`,
            `Current price: $${n(f.price)}`,
            `52-week high: $${n(f.high52)}, low: $${n(f.low52)}`,
            `Position within the 52-week range (0 low, 1 high): ${n(f.rangePosition)}`,
            `Distance from high: ${pct(f.fromHighPct)}`,
            `Above low: ${pct(fromLow)}`,
            `5-day closing average: $${n(f.sma5)}; the price is ${pct(f.vsSma5Pct)} ${below ? 'below' : 'above'} this average`,
            `IEX volume on the last full trading day / 20-day average: ${n(f.volumeRatio)}x`,
            '',
            'Lessons:',
          ];
    return [...lines, ...lessons.map((l) => `${l.id}: ${l.code} ${l.title}`)].join('\n');
  }

  private parse(text: string, lessons: LessonOption[]): GeneratedInsight {
    const raw = JSON.parse(text) as Record<string, unknown>;
    const str = (key: string, max: number): string => {
      const value = raw[key];
      if (typeof value !== 'string' || value.trim().length === 0 || value.length > max) {
        throw new Error(`Gemini field ${key} invalid`);
      }
      return value.trim();
    };
    const lessonId = typeof raw.relatedLessonId === 'string' ? raw.relatedLessonId : null;
    return {
      summary: str('summary', MAX_SUMMARY),
      price: str('price', MAX_POINT),
      volume: str('volume', MAX_POINT),
      relatedLessonId: lessons.some((l) => l.id === lessonId) ? lessonId : null,
    };
  }
}

import { Prisma } from '@prisma/client';
import { formatPct } from '../format';
import { GeneratedInsight, LessonOption, MarketFacts } from '../insight.types';
import { InsightGenerator } from './insight-generator.interface';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 12000;
const MAX_SUMMARY = 320;
const MAX_POINT = 200;

const SYSTEM_PROMPT = [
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
].join('\n');

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const num = (value: Prisma.Decimal, dp = 2) => value.toDecimalPlaces(dp).toFixed(dp).replace('.', ',');

export class GeminiInsightGenerator implements InsightGenerator {
  readonly source = 'ai' as const;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async generate(facts: MarketFacts, lessons: LessonOption[]): Promise<GeneratedInsight> {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(this.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: this.userPrompt(facts, lessons) }] }],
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

  private userPrompt(f: MarketFacts, lessons: LessonOption[]): string {
    const fromLow = f.low52.isZero() ? new Prisma.Decimal(0) : f.price.minus(f.low52).dividedBy(f.low52).times(100);
    return [
      `Sembol: ${f.symbol}`,
      `Güncel fiyat: $${num(f.price)}`,
      `52 hafta en yüksek: $${num(f.high52)}, en düşük: $${num(f.low52)}`,
      `52 haftalık aralıktaki konum (0 dip, 1 zirve): ${num(f.rangePosition)}`,
      `Zirveye uzaklık: %${formatPct(f.fromHighPct)}`,
      `Dibin üzerinde: %${formatPct(fromLow)}`,
      `Son 5 günün kapanış ortalaması: $${num(f.sma5)}; fiyat bu ortalamanın %${formatPct(f.vsSma5Pct)} ${f.vsSma5Pct.isNegative() ? 'altında' : 'üzerinde'}`,
      `Son tam işlem günü IEX hacmi / 20 günlük ortalama: ${num(f.volumeRatio)} kat`,
      '',
      'Dersler:',
      ...lessons.map((l) => `${l.id}: ${l.code} ${l.title}`),
    ].join('\n');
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

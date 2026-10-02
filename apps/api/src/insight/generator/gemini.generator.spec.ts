import { D } from '../../common/prisma/decimal';
import { MarketFacts } from '../insight.types';
import { GeminiInsightGenerator } from './gemini.generator';

const facts: MarketFacts = {
  symbol: 'ABC',
  price: D(150),
  high52: D(200),
  low52: D(100),
  rangePosition: D('0.5'),
  fromHighPct: D(25),
  sma5: D(148),
  vsSma5Pct: D('1.35'),
  lastVolume: D(1200),
  avgVolume20: D(1000),
  volumeRatio: D('1.2'),
};

const lessons = [
  { id: 'l-3-5', code: '3.5', title: 'Hacim' },
  { id: 'l-3-3', code: '3.3', title: 'Trend' },
];

function mockFetch(status: number, body: unknown) {
  const fn = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  global.fetch = fn as unknown as typeof fetch;
  return fn;
}

const reply = (payload: unknown) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] });

describe('GeminiInsightGenerator', () => {
  const generator = new GeminiInsightGenerator('key', 'gemini-test');

  it('parses structured output and sends the key as a header', async () => {
    const fetchMock = mockFetch(200, reply({ summary: 'Özet.', price: 'Fiyat.', volume: 'Hacim.', relatedLessonId: 'l-3-5' }));
    const insight = await generator.generate(facts, lessons, 'tr');
    expect(insight).toEqual({ summary: 'Özet.', price: 'Fiyat.', volume: 'Hacim.', relatedLessonId: 'l-3-5' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('gemini-test:generateContent');
    expect(init.headers['x-goog-api-key']).toBe('key');
    expect(url).not.toContain('key=');
  });

  it('asks for English output with English number formats', async () => {
    const fetchMock = mockFetch(200, reply({ summary: 'Summary.', price: 'Price.', volume: 'Volume.', relatedLessonId: 'l-3-5' }));
    await generator.generate(facts, lessons, 'en');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.systemInstruction.parts[0].text).toContain('plain English');
    expect(body.contents[0].parts[0].text).toContain('Distance from high: 25%');
    expect(body.contents[0].parts[0].text).toContain('$150.00');
  });

  it('drops lesson ids outside the whitelist', async () => {
    mockFetch(200, reply({ summary: 'Özet.', price: 'Fiyat.', volume: 'Hacim.', relatedLessonId: 'l-9-9' }));
    expect((await generator.generate(facts, lessons, 'tr')).relatedLessonId).toBeNull();
  });

  it('throws on quota errors so the service can fall back', async () => {
    mockFetch(429, { error: 'quota' });
    await expect(generator.generate(facts, lessons, 'tr')).rejects.toThrow('Gemini 429');
  });

  it('throws on empty fields', async () => {
    mockFetch(200, reply({ summary: '', price: 'Fiyat.', volume: 'Hacim.', relatedLessonId: 'l-3-5' }));
    await expect(generator.generate(facts, lessons, 'tr')).rejects.toThrow('summary');
  });
});

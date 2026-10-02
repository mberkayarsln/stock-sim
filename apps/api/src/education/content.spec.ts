import { CONTENT, assertSameShape, lessonEntry } from './content';

describe('education content', () => {
  it('loads every lesson in both languages', () => {
    const ids = (lang: 'tr' | 'en') => CONTENT[lang].flatMap((l) => l.lessons.map((x) => x.id));
    expect(ids('en')).toEqual(ids('tr'));
    expect(ids('tr').length).toBeGreaterThan(0);
  });

  it('serves translated text for the same lesson id', () => {
    expect(lessonEntry('l-1-1', 'tr')?.lesson.title).toBe('Borsa ve hisse senedi');
    expect(lessonEntry('l-1-1', 'en')?.lesson.title).toBe('Stock market and shares');
  });

  it('rejects a translation whose structure differs', () => {
    const broken = structuredClone(CONTENT.en);
    broken[0].lessons[0].quiz[0].correct = (broken[0].lessons[0].quiz[0].correct + 1) % 3;
    expect(() => assertSameShape(CONTENT.tr, broken, 'en')).toThrow('does not match');
  });
});

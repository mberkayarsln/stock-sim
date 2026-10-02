import { parseLanguage } from './language';

describe('parseLanguage', () => {
  it('maps Turkish preferences to tr and everything else to en', () => {
    expect(parseLanguage('tr')).toBe('tr');
    expect(parseLanguage('tr-TR,tr;q=0.9')).toBe('tr');
    expect(parseLanguage('en-US')).toBe('en');
    expect(parseLanguage('de')).toBe('en');
    expect(parseLanguage(undefined)).toBe('en');
  });
});

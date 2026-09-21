import { toMic } from './exchange-mic.map';

describe('toMic', () => {
  it('maps known exchanges to MIC', () => {
    expect(toMic('NASDAQ')).toBe('XNAS');
    expect(toMic('NYSE')).toBe('XNYS');
    expect(toMic('ARCA')).toBe('ARCX');
    expect(toMic('AMEX')).toBe('XASE');
  });

  it('is case and whitespace insensitive', () => {
    expect(toMic(' nasdaq ')).toBe('XNAS');
  });

  it('returns null for unknown exchange', () => {
    expect(toMic('MOONMARKET')).toBeNull();
  });
});

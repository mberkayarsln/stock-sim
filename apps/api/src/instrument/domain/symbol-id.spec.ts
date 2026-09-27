import { SymbolId } from './symbol-id';

describe('SymbolId', () => {
  it('normalizes exchange and symbol to upper case', () => {
    const id = SymbolId.of('nasdaq', 'aapl');
    expect(id.exchange).toBe('NASDAQ');
    expect(id.symbol).toBe('AAPL');
  });

  it('derives MIC from exchange when not given', () => {
    expect(SymbolId.of('NASDAQ', 'AAPL').mic).toBe('XNAS');
    expect(SymbolId.of('NYSE', 'BA').mic).toBe('XNYS');
  });

  it('falls back to unknown MIC for unmapped exchange', () => {
    expect(SymbolId.of('MARS', 'XYZ').mic).toBe('XXXX');
  });

  it('keys and compares by MIC + symbol', () => {
    const a = SymbolId.of('NASDAQ', 'AAPL');
    const b = SymbolId.of('NASDAQ', 'AAPL', 'XNAS');
    expect(a.key()).toBe('XNAS:AAPL');
    expect(a.equals(b)).toBe(true);
    expect(a.equals(SymbolId.of('NYSE', 'AAPL'))).toBe(false);
  });

  it('rejects empty parts', () => {
    expect(() => SymbolId.of('', 'AAPL')).toThrow();
    expect(() => SymbolId.of('NASDAQ', '  ')).toThrow();
  });
});

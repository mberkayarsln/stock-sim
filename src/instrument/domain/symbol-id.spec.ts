import { SymbolId } from './symbol-id';

describe('SymbolId', () => {
  it('normalizes to uppercase and trims', () => {
    const id = SymbolId.of(' xnas ', ' aapl ');
    expect(id.exchange).toBe('XNAS');
    expect(id.symbol).toBe('AAPL');
  });

  it('builds composite key', () => {
    expect(SymbolId.of('XNAS', 'AAPL').key).toBe('XNAS:AAPL');
  });

  it('equals only when both parts match', () => {
    const a = SymbolId.of('XNAS', 'AAPL');
    expect(a.equals(SymbolId.of('xnas', 'aapl'))).toBe(true);
    expect(a.equals(SymbolId.of('XNYS', 'AAPL'))).toBe(false);
    expect(a.equals(SymbolId.of('XNAS', 'MSFT'))).toBe(false);
  });

  it('rejects empty exchange or symbol', () => {
    expect(() => SymbolId.of('', 'AAPL')).toThrow();
    expect(() => SymbolId.of('XNAS', '   ')).toThrow();
  });
});

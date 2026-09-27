import { resolveTimeframe, TIMEFRAMES } from './timeframe';

describe('resolveTimeframe', () => {
  it('maps intraday timeframe to Alpaca resolution', () => {
    const r = resolveTimeframe('1G');
    expect(r.alpaca).toBe('5Min');
    expect(r.limit).toBeGreaterThan(0);
    expect(Date.parse(r.start)).toBeLessThan(Date.now());
  });

  it('maps long ranges to daily/weekly bars', () => {
    expect(resolveTimeframe('1Y').alpaca).toBe('1Day');
    expect(resolveTimeframe('5Y').alpaca).toBe('1Week');
  });

  it('covers every timeframe', () => {
    for (const tf of TIMEFRAMES) {
      expect(resolveTimeframe(tf).alpaca).toBeTruthy();
    }
  });
});

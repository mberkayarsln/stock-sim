import { Decimal } from 'decimal.js';
import { newAvgCost, realizedPnl } from './position-math';

const d = (v: string) => new Decimal(v);

describe('newAvgCost', () => {
  it('sets avg cost on first buy', () => {
    expect(newAvgCost(d('0'), d('0'), d('10'), d('100')).equals(d('100'))).toBe(
      true,
    );
  });

  it('weights average across two buys', () => {
    const avg = newAvgCost(d('10'), d('100'), d('10'), d('120'));
    expect(avg.equals(d('110'))).toBe(true);
  });

  it('handles fractional weighting precisely', () => {
    const avg = newAvgCost(d('3'), d('10'), d('1'), d('14'));
    expect(avg.equals(d('11'))).toBe(true);
  });
});

describe('realizedPnl', () => {
  it('computes gain minus commission', () => {
    const pnl = realizedPnl(d('120'), d('100'), d('5'), d('0.6'));
    expect(pnl.equals(d('99.4'))).toBe(true);
  });

  it('can be negative on a loss', () => {
    const pnl = realizedPnl(d('90'), d('100'), d('5'), d('0.45'));
    expect(pnl.equals(d('-50.45'))).toBe(true);
  });
});

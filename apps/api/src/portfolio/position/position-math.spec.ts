import { newAverageCost, realizedPnl } from './position-math';
import { D } from '../../common/prisma/decimal';

describe('position-math', () => {
  it('computes weighted average cost on buys', () => {
    const avg = newAverageCost(D('10'), D('100'), D('10'), D('120'));
    expect(avg.toString()).toBe('110');
  });

  it('opens a position at fill price when empty', () => {
    const avg = newAverageCost(D('0'), D('0'), D('5'), D('42.5'));
    expect(avg.toString()).toBe('42.5');
  });

  it('computes realized PnL net of commission', () => {
    const pnl = realizedPnl(D('120'), D('100'), D('10'), D('4.8'));
    expect(pnl.toString()).toBe('195.2');
  });
});

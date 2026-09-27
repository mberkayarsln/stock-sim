import { limitFillPrice } from './limit-condition';
import { D } from '../common/prisma/decimal';

describe('limitFillPrice', () => {
  it('fills a buy at or below the limit', () => {
    expect(limitFillPrice('BUY', D('99'), D('100'))?.toString()).toBe('99');
    expect(limitFillPrice('BUY', D('100'), D('100'))?.toString()).toBe('100');
    expect(limitFillPrice('BUY', D('101'), D('100'))).toBeNull();
  });

  it('fills a sell at or above the limit', () => {
    expect(limitFillPrice('SELL', D('101'), D('100'))?.toString()).toBe('101');
    expect(limitFillPrice('SELL', D('100'), D('100'))?.toString()).toBe('100');
    expect(limitFillPrice('SELL', D('99'), D('100'))).toBeNull();
  });
});

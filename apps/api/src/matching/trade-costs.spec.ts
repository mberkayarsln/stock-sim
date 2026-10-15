import { Currency, Prisma } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { TradeCosts } from './trade-costs';

const D = (v: string) => new Prisma.Decimal(v);

describe('TradeCosts', () => {
  const costs = new TradeCosts(Object.assign(new AppConfig(), { COMMISSION_RATE: 0.0004, OPTION_COMMISSION_PER_CONTRACT: 0.65 }));

  it('charges shares a rate on the notional', () => {
    expect(costs.buyTotal({ type: 'STOCK', currency: Currency.USD, multiplier: 1 }, D('120'), D('10')).toString()).toBe('1200.48');
  });

  it('charges options a fixed fee per contract on top of premium times multiplier', () => {
    const option = { type: 'OPTION' as const, currency: Currency.USD, multiplier: 100 };
    expect(costs.commission(option, D('35000'), D('3')).toString()).toBe('1.95');
    expect(costs.buyTotal(option, D('12.24'), D('3')).toString()).toBe('3673.95');
  });
});

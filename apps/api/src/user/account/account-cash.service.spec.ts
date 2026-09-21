import { Decimal } from 'decimal.js';
import { Prisma } from '@prisma/client';
import { Currency } from '../../common/money/currency.enum';
import { AccountCashService } from './account-cash.service';

const pd = (v: string) => new Prisma.Decimal(v);

function txWith(wallet: any) {
  return {
    wallet: {
      findUnique: jest.fn().mockResolvedValue(wallet),
      update: jest.fn().mockResolvedValue({}),
    },
  };
}

describe('AccountCashService', () => {
  const svc = new AccountCashService();

  it('availableCash = balance - reserved', async () => {
    const tx = txWith({ balance: pd('1000'), reserved: pd('200') });
    const avail = await svc.availableCash(tx as any, 'u1', Currency.USD);
    expect(avail.equals(new Decimal('800'))).toBe(true);
  });

  it('availableCash is zero when wallet missing', async () => {
    const tx = txWith(null);
    const avail = await svc.availableCash(tx as any, 'u1', Currency.USD);
    expect(avail.isZero()).toBe(true);
  });

  it('debit decrements balance', async () => {
    const tx = txWith({ balance: pd('1000'), reserved: pd('0') });
    await svc.debit(tx as any, 'u1', Currency.USD, new Decimal('100'));
    const data = tx.wallet.update.mock.calls[0][0].data;
    expect(data.balance.decrement.toString()).toBe('100');
  });

  it('credit increments balance', async () => {
    const tx = txWith({ balance: pd('1000'), reserved: pd('0') });
    await svc.credit(tx as any, 'u1', Currency.USD, new Decimal('50'));
    const data = tx.wallet.update.mock.calls[0][0].data;
    expect(data.balance.increment.toString()).toBe('50');
  });

  it('block/release adjust reserved', async () => {
    const tx = txWith({ balance: pd('1000'), reserved: pd('0') });
    await svc.block(tx as any, 'u1', Currency.USD, new Decimal('300'));
    expect(tx.wallet.update.mock.calls[0][0].data.reserved.increment.toString()).toBe(
      '300',
    );
    await svc.release(tx as any, 'u1', Currency.USD, new Decimal('300'));
    expect(tx.wallet.update.mock.calls[1][0].data.reserved.decrement.toString()).toBe(
      '300',
    );
  });
});

import { Prisma } from '@prisma/client';
import { formatReturn } from './format-return';

describe('formatReturn', () => {
  it('shows two significant digits under one percent', () => {
    expect(formatReturn(new Prisma.Decimal('4.21'), 'tr')).toBe('+%4,2');
    expect(formatReturn(new Prisma.Decimal('4.21'), 'en')).toBe('+4.2%');
    expect(formatReturn(new Prisma.Decimal('-6.45'), 'tr')).toBe('−%6,5');
    expect(formatReturn(new Prisma.Decimal('0.023'), 'en')).toBe('+0.023%');
    expect(formatReturn(new Prisma.Decimal('0.0031'), 'tr')).toBe('+%0,0031');
    expect(formatReturn(new Prisma.Decimal('0.000573'), 'en')).toBe('+0.00057%');
    expect(formatReturn(new Prisma.Decimal('0'), 'tr')).toBe('%0,00');
    expect(formatReturn(new Prisma.Decimal('-0.456'), 'tr')).toBe('−%0,46');
  });
});

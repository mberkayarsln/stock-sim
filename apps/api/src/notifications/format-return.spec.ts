import { Prisma } from '@prisma/client';
import { formatReturn } from './format-return';

describe('formatReturn', () => {
  it('formats signed one-decimal returns per language', () => {
    expect(formatReturn(new Prisma.Decimal('4.21'), 'tr')).toBe('+%4,2');
    expect(formatReturn(new Prisma.Decimal('4.21'), 'en')).toBe('+4.2%');
    expect(formatReturn(new Prisma.Decimal('-6.45'), 'tr')).toBe('−%6,5');
    expect(formatReturn(new Prisma.Decimal('0.02'), 'en')).toBe('0.0%');
  });
});

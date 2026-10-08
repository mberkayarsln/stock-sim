import { Prisma } from '@prisma/client';
import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('rounds half up to two decimals', () => {
    expect(formatPrice(new Prisma.Decimal('727.765'), 'en')).toBe('727.77');
    expect(formatPrice(new Prisma.Decimal('332.72'), 'en')).toBe('332.72');
    expect(formatPrice(new Prisma.Decimal('1.004'), 'en')).toBe('1.00');
  });

  it('uses the separators of the language', () => {
    expect(formatPrice(new Prisma.Decimal('1234.5'), 'en')).toBe('1,234.50');
    expect(formatPrice(new Prisma.Decimal('1234.5'), 'tr')).toBe('1.234,50');
  });
});

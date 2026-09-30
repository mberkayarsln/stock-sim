import { Prisma } from '@prisma/client';

export function formatPct(value: Prisma.Decimal): string {
  const text = value.abs().toDecimalPlaces(1).toFixed(1).replace('.', ',');
  return text.endsWith(',0') ? text.slice(0, -2) : text;
}

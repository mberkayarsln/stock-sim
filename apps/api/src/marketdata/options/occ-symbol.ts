import { OptionType, Prisma } from '@prisma/client';

export interface OccParts {
  underlying: string;
  expiration: string;
  type: OptionType;
  strike: Prisma.Decimal;
}

const OCC_PATTERN = /^([A-Z0-9]{1,6})(\d{2})(\d{2})(\d{2})([CP])(\d{8})$/;

export function parseOcc(symbol: string): OccParts | null {
  const match = OCC_PATTERN.exec(symbol.trim().toUpperCase());
  if (!match) return null;
  const [, root, yy, mm, dd, cp, strike] = match;
  return {
    underlying: root,
    expiration: `20${yy}-${mm}-${dd}`,
    type: cp === 'C' ? OptionType.CALL : OptionType.PUT,
    strike: new Prisma.Decimal(strike).dividedBy(1000),
  };
}

export function formatOcc(parts: OccParts): string {
  const [yyyy, mm, dd] = parts.expiration.split('-');
  const strike = parts.strike.times(1000).toFixed(0).padStart(8, '0');
  return `${parts.underlying.toUpperCase()}${yyyy.slice(2)}${mm}${dd}${parts.type === OptionType.CALL ? 'C' : 'P'}${strike}`;
}

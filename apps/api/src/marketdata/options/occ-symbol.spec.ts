import { OptionType, Prisma } from '@prisma/client';
import { formatOcc, parseOcc } from './occ-symbol';

describe('OCC option symbols', () => {
  it('parses root, expiration, type and strike', () => {
    expect(parseOcc('AAPL261120C00400000')).toEqual({
      underlying: 'AAPL',
      expiration: '2026-11-20',
      type: OptionType.CALL,
      strike: new Prisma.Decimal('400'),
    });
    expect(parseOcc('SPY261218P00512500')?.strike.toString()).toBe('512.5');
    expect(parseOcc('F261120P00012000')?.underlying).toBe('F');
  });

  it('rejects malformed symbols', () => {
    expect(parseOcc('AAPL')).toBeNull();
    expect(parseOcc('AAPL261120X00400000')).toBeNull();
    expect(parseOcc('TOOLONGX261120C00400000')).toBeNull();
  });

  it('formats back to the same symbol', () => {
    for (const symbol of ['AAPL261120C00400000', 'SPY261218P00512500', 'F261120P00012000']) {
      expect(formatOcc(parseOcc(symbol)!)).toBe(symbol);
    }
  });
});

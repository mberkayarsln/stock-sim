import { ConfigService } from '@nestjs/config';
import { Currency } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { IdentityBridgeService } from './identity-bridge.service';

const config = {
  getOrThrow: () => 100000,
} as unknown as ConfigService;

describe('IdentityBridgeService', () => {
  it('returns existing user without creating', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u1',
          supabaseId: 'sb1',
          email: 'a@b.com',
        }),
      },
      $transaction: jest.fn(),
    } as unknown as PrismaService;

    const svc = new IdentityBridgeService(prisma, config);
    const result = await svc.resolve('sb1', 'a@b.com');

    expect(result).toEqual({
      userId: 'u1',
      supabaseId: 'sb1',
      email: 'a@b.com',
    });
    expect((prisma as any).$transaction).not.toHaveBeenCalled();
  });

  it('provisions user and a USD wallet atomically when missing', async () => {
    const walletCreate = jest.fn().mockResolvedValue({});
    const userCreate = jest.fn().mockResolvedValue({
      id: 'u2',
      supabaseId: 'sb2',
      email: 'c@d.com',
    });
    const tx = {
      user: { create: userCreate },
      wallet: { create: walletCreate },
    };
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((cb: any) => cb(tx)),
    } as unknown as PrismaService;

    const svc = new IdentityBridgeService(prisma, config);
    const result = await svc.resolve('sb2', 'c@d.com');

    expect(result.userId).toBe('u2');
    expect(userCreate).toHaveBeenCalledWith({
      data: { supabaseId: 'sb2', email: 'c@d.com' },
    });
    const walletData = walletCreate.mock.calls[0][0].data;
    expect(walletData.userId).toBe('u2');
    expect(walletData.currency).toBe(Currency.USD);
    expect(walletData.balance.toString()).toBe('100000');
  });
});

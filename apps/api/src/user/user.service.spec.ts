import { Currency } from '@prisma/client';
import { UserService } from './user.service';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';

describe('UserService', () => {
  let prisma: { user: { findUnique: jest.Mock; upsert: jest.Mock }; wallet: { upsert: jest.Mock } };
  let service: UserService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({ id: 'u1' }),
      },
      wallet: { upsert: jest.fn().mockResolvedValue({}) },
    };
    const config = Object.assign(new AppConfig(), { STARTING_CASH: 100000 });
    service = new UserService(prisma as unknown as PrismaService, config);
  });

  it('upserts the user and seeds a USD wallet with starting cash', async () => {
    const result = await service.ensureUser('sub-1', 'ece@example.com');

    expect(result).toEqual({ id: 'u1' });
    expect(prisma.user.upsert).toHaveBeenCalledWith({
      where: { supabaseId: 'sub-1' },
      update: { email: 'ece@example.com' },
      create: { supabaseId: 'sub-1', email: 'ece@example.com' },
    });
    const walletCall = prisma.wallet.upsert.mock.calls[0][0];
    expect(walletCall.where).toEqual({ userId_currency: { userId: 'u1', currency: Currency.USD } });
    expect(walletCall.create.balance.toString()).toBe('100000');
  });
});

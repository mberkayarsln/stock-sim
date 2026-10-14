import { Currency } from '@prisma/client';
import { UserService } from './user.service';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppleTokenRevoker } from './apple-token-revoker';

const noApple = { configured: false, revokeWithAuthorizationCode: jest.fn() } as unknown as AppleTokenRevoker;

describe('UserService', () => {
  let prisma: { user: { findUnique: jest.Mock; upsert: jest.Mock; updateMany: jest.Mock; delete: jest.Mock }; wallet: { upsert: jest.Mock } };
  let service: UserService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({ id: 'u1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        delete: jest.fn().mockResolvedValue({}),
      },
      wallet: { upsert: jest.fn().mockResolvedValue({}) },
    };
    const config = Object.assign(new AppConfig(), { STARTING_CASH: 100000 });
    service = new UserService(prisma as unknown as PrismaService, config, new EventEmitter2(), noApple);
  });

  it('upserts the user and seeds a USD wallet with starting cash', async () => {
    const result = await service.ensureUser('sub-1', 'ece@example.com');

    expect(result).toEqual({ id: 'u1' });
    expect(prisma.user.upsert).toHaveBeenCalledWith({
      where: { supabaseId: 'sub-1' },
      update: { email: 'ece@example.com', isGuest: false },
      create: { supabaseId: 'sub-1', email: 'ece@example.com', isGuest: false, firstName: undefined, lastName: undefined },
    });
    const walletCall = prisma.wallet.upsert.mock.calls[0][0];
    expect(walletCall.where).toEqual({ userId_currency: { userId: 'u1', currency: Currency.USD } });
    expect(walletCall.create.balance.toString()).toBe('100000');
  });

  it('fills in names when a nameless request created the user first', async () => {
    prisma.user.upsert.mockResolvedValueOnce({ id: 'u1', firstName: null });
    await service.ensureUser('sub-1', 'ece@example.com');

    prisma.user.findUnique.mockResolvedValueOnce({ id: 'u1', firstName: null });
    prisma.user.upsert.mockResolvedValueOnce({ id: 'u1', firstName: 'Ece' });
    await service.ensureUser('sub-1', 'ece@example.com', { firstName: 'Ece', lastName: 'Yılmaz' });

    expect(prisma.user.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({ update: { email: 'ece@example.com', isGuest: false, firstName: 'Ece', lastName: 'Yılmaz' } }),
    );

    prisma.user.upsert.mockClear();
    await service.ensureUser('sub-1', 'ece@example.com', { firstName: 'Ece', lastName: 'Yılmaz' });
    expect(prisma.user.upsert).not.toHaveBeenCalled();
  });

  it('updates a guest when the same user upgrades to an account', async () => {
    await service.ensureUser('sub-1', null, undefined, true);
    expect(prisma.user.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ update: { email: null, isGuest: true } }));

    await service.ensureUser('sub-1', null, undefined, true);
    expect(prisma.user.upsert).toHaveBeenCalledTimes(1);

    await service.ensureUser('sub-1', 'ece@example.com', undefined, false);
    expect(prisma.user.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.user.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ update: { email: 'ece@example.com', isGuest: false } }));
  });

  it('marks a first-run step only once', async () => {
    await service.markFirstRunDone('u1', 'tour');
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', tourDoneAt: null },
      data: { tourDoneAt: expect.any(Date) },
    });
  });

  it('refuses to delete an account when the service role key is missing', async () => {
    await expect(service.deleteAccount('u1', 'sub-1')).rejects.toThrow('Account deletion is not configured');
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('deletes the sign-in account first, then the user data', async () => {
    const config = Object.assign(new AppConfig(), { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' });
    const emitter = new EventEmitter2();
    const deleted = jest.fn();
    emitter.on('user.deleted', deleted);
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock as unknown as typeof fetch;
    const svc = new UserService(prisma as unknown as PrismaService, config, emitter, noApple);

    await svc.deleteAccount('u1', 'sub-1');

    expect(fetchMock).toHaveBeenCalledWith('https://x.supabase.co/auth/v1/admin/users/sub-1', expect.objectContaining({ method: 'DELETE' }));
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    expect(deleted).toHaveBeenCalledWith({ userId: 'u1' });
  });

  it('keeps the user data when the sign-in account cannot be deleted', async () => {
    const config = Object.assign(new AppConfig(), { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' });
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    const svc = new UserService(prisma as unknown as PrismaService, config, new EventEmitter2(), noApple);

    await expect(svc.deleteAccount('u1', 'sub-1')).rejects.toThrow('Could not delete the sign-in account');
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('revokes Sign in with Apple before deleting anything', async () => {
    const config = Object.assign(new AppConfig(), { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' });
    const order: string[] = [];
    const apple = {
      configured: true,
      revokeWithAuthorizationCode: jest.fn(async () => { order.push('apple'); }),
    } as unknown as AppleTokenRevoker;
    global.fetch = jest.fn(async () => { order.push('supabase'); return { ok: true, status: 200 }; }) as unknown as typeof fetch;
    prisma.user.delete.mockImplementation(async () => { order.push('db'); return {}; });
    const svc = new UserService(prisma as unknown as PrismaService, config, new EventEmitter2(), apple);

    await svc.deleteAccount('u1', 'sub-1', 'apple-code');

    expect(apple.revokeWithAuthorizationCode).toHaveBeenCalledWith('apple-code');
    expect(order).toEqual(['apple', 'supabase', 'db']);
  });

  it('keeps everything when Apple revocation fails', async () => {
    const config = Object.assign(new AppConfig(), { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' });
    const apple = { configured: true, revokeWithAuthorizationCode: jest.fn().mockRejectedValue(new Error('400')) } as unknown as AppleTokenRevoker;
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    const svc = new UserService(prisma as unknown as PrismaService, config, new EventEmitter2(), apple);

    await expect(svc.deleteAccount('u1', 'sub-1', 'apple-code')).rejects.toThrow('Could not revoke Sign in with Apple');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('reports whether the sign-in account has a password', async () => {
    const user = { id: 'u1', supabaseId: '00000000-0000-0000-0000-000000000001', email: 'a@b.c', firstName: null, lastName: null, onboardingDoneAt: null, tourDoneAt: null, notifyOrders: true, notifyPriceAlerts: true, showTips: false };
    const db = { ...prisma, user: { ...prisma.user, findUnique: jest.fn().mockResolvedValue(user) }, $queryRaw: jest.fn() };
    const svc = new UserService(db as unknown as PrismaService, new AppConfig(), new EventEmitter2(), noApple);

    db.$queryRaw.mockResolvedValueOnce([{ has_password: false }]);
    expect((await svc.getProfile('u1')).hasPassword).toBe(false);
    db.$queryRaw.mockResolvedValueOnce([{ has_password: true }]);
    expect((await svc.getProfile('u1')).hasPassword).toBe(true);
  });
});

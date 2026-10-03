import { PrismaService } from '../prisma/prisma.service';
import { TIPS, parseTips } from './tips';
import { TipsService } from './tips.service';

function setup(options: { showTips?: boolean; dismissed?: string[]; positions?: number; pending?: number } = {}) {
  const prisma = {
    user: { findUnique: jest.fn().mockResolvedValue({ showTips: options.showTips ?? true }) },
    tipProgress: {
      findMany: jest.fn().mockResolvedValue((options.dismissed ?? []).map((tipId) => ({ tipId }))),
      upsert: jest.fn(),
    },
    position: { count: jest.fn().mockResolvedValue(options.positions ?? 0) },
    order: { count: jest.fn().mockResolvedValue(options.pending ?? 0) },
  };
  return { prisma, service: new TipsService(prisma as unknown as PrismaService) };
}

describe('tips content', () => {
  it('loads every tip with Turkish and English text', () => {
    expect(TIPS.length).toBeGreaterThan(0);
    for (const tip of TIPS) {
      expect(tip.text.tr.title && tip.text.en.title).toBeTruthy();
    }
  });

  it('rejects unknown screens and conditions', () => {
    const text = { title: 'a', body: 'b' };
    expect(() => parseTips({ tips: [{ id: 'x', screen: 'nowhere', order: 1, tr: text, en: text }] })).toThrow('unknown screen');
    expect(() => parseTips({ tips: [{ id: 'x', screen: 'home', order: 1, condition: 'rich', tr: text, en: text }] })).toThrow('unknown condition');
  });
});

describe('TipsService', () => {
  it('returns the first tip for the screen in the requested language', async () => {
    const { service } = setup();
    expect(await service.next('u1', 'home', 'tr')).toMatchObject({ id: 'home-account-value', title: 'Hesap değeriniz' });
    expect(await service.next('u1', 'home', 'en')).toMatchObject({ id: 'home-account-value', title: 'Your account value' });
  });

  it('skips dismissed tips and tips whose condition is not met', async () => {
    expect(await setup({ dismissed: ['home-account-value'] }).service.next('u1', 'home', 'tr')).toBeNull();
    expect(await setup({ dismissed: ['home-account-value'], positions: 1 }).service.next('u1', 'home', 'tr')).toMatchObject({ id: 'home-average-cost' });
    expect(await setup().service.next('u1', 'orders', 'tr')).toBeNull();
    expect(await setup({ pending: 2 }).service.next('u1', 'orders', 'tr')).toMatchObject({ id: 'orders-cancel' });
  });

  it('returns nothing when the user turned tips off', async () => {
    const { prisma, service } = setup({ showTips: false });
    expect(await service.next('u1', 'home', 'tr')).toBeNull();
    expect(prisma.tipProgress.findMany).not.toHaveBeenCalled();
  });

  it('records a dismissal only for known tips', async () => {
    const { prisma, service } = setup();
    await service.dismiss('u1', 'learn-tasks');
    expect(prisma.tipProgress.upsert).toHaveBeenCalledWith(expect.objectContaining({ create: { userId: 'u1', tipId: 'learn-tasks' } }));
    await expect(service.dismiss('u1', 'nope')).rejects.toThrow('Tip not found');
  });
});

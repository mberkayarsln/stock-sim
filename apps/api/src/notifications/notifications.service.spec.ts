import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { PushService } from './push.service';
import { UserEventsGateway } from './user-events.gateway';

describe('NotificationsService.onLeaderboardClosed', () => {
  function setup(existingUserIds: string[]) {
    const prisma = {
      notification: {
        findMany: jest.fn().mockResolvedValue(existingUserIds.map((userId) => ({ userId }))),
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };
    const push = { sendToUser: jest.fn().mockResolvedValue(undefined) };
    const events = { notificationCreated: jest.fn() };
    const service = new NotificationsService(prisma as unknown as PrismaService, push as unknown as PushService, events as unknown as UserEventsGateway);
    return { service, prisma, push, events };
  }

  const event = {
    period: 'WEEK' as const,
    key: '2026-W42',
    results: [
      { userId: 'a', rank: 2, returnPct: '10.2' },
      { userId: 'b', rank: 12, returnPct: '4.21' },
    ],
  };

  it('stores one result per user and pushes localized text', async () => {
    const { service, prisma, push, events } = setup([]);
    await service.onLeaderboardClosed(event);

    const rows = prisma.notification.createMany.mock.calls[0][0].data;
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ userId: 'b', kind: 'LEADERBOARD_RESULT', leaderboardKey: '2026-W42', leaderboardRank: 12, body: 'You finished the week at #12 · +4.2%' });
    expect(rows[0].body).toBe('Congratulations! You finished the week at #2 · +10.2%');

    const build = push.sendToUser.mock.calls[1][1];
    expect(build('tr')).toEqual({ title: 'Haftalık sıralama', body: 'Haftayı 12. sırada bitirdiniz · +%4,2' });
    expect(push.sendToUser.mock.calls[0][2]).toEqual({ type: 'leaderboard' });
    expect(events.notificationCreated).toHaveBeenCalledTimes(2);
  });

  it('does not notify the same user twice for a week', async () => {
    const { service, prisma, push } = setup(['a']);
    await service.onLeaderboardClosed(event);
    expect(prisma.notification.createMany.mock.calls[0][0].data.map((r: { userId: string }) => r.userId)).toEqual(['b']);
    expect(push.sendToUser).toHaveBeenCalledTimes(1);
  });

  it('skips when everyone was already notified', async () => {
    const { service, prisma, push } = setup(['a', 'b']);
    await service.onLeaderboardClosed(event);
    expect(prisma.notification.createMany).not.toHaveBeenCalled();
    expect(push.sendToUser).not.toHaveBeenCalled();
  });
});

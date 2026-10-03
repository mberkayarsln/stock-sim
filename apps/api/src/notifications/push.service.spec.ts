import { PrismaService } from '../prisma/prisma.service';
import { PushService } from './push.service';

describe('PushService', () => {
  it('sends localized messages and drops unregistered devices', async () => {
    const prisma = {
      pushToken: {
        findMany: jest.fn().mockResolvedValue([
          { token: 'ExponentPushToken[a]', language: 'tr' },
          { token: 'ExponentPushToken[b]', language: 'en' },
        ]),
        deleteMany: jest.fn(),
      },
    };
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ status: 'ok' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }] }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    await new PushService(prisma as unknown as PrismaService).sendToUser(
      'u1',
      (lang) => ({ title: lang === 'tr' ? 'Merhaba' : 'Hello', body: '' }),
      { type: 'order' },
    );

    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.map((m: { title: string }) => m.title)).toEqual(['Merhaba', 'Hello']);
    expect(prisma.pushToken.deleteMany).toHaveBeenCalledWith({ where: { token: { in: ['ExponentPushToken[b]'] } } });
  });

  it('does not call Expo when the user has no devices', async () => {
    const prisma = { pushToken: { findMany: jest.fn().mockResolvedValue([]) } };
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    await new PushService(prisma as unknown as PrismaService).sendToUser('u1', () => ({ title: '', body: '' }), {});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Language, parseLanguage } from '../common/i18n/language';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export interface PushContent {
  title: string;
  body: string;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(private readonly prisma: PrismaService) {}

  async register(userId: string, token: string, language: Language): Promise<void> {
    await this.prisma.pushToken.upsert({
      where: { token },
      update: { userId, language },
      create: { userId, token, language },
    });
  }

  async unregister(userId: string, token: string): Promise<void> {
    await this.prisma.pushToken.deleteMany({ where: { userId, token } });
  }

  async sendToUser(userId: string, content: (lang: Language) => PushContent, data: Record<string, string>): Promise<void> {
    const tokens = await this.prisma.pushToken.findMany({ where: { userId } });
    if (tokens.length === 0) {
      return;
    }
    const messages = tokens.map((t) => ({ to: t.token, sound: 'default', data, ...content(parseLanguage(t.language)) }));
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(messages),
      });
      if (!response.ok) {
        this.logger.warn(`Expo push failed with ${response.status}`);
        return;
      }
      const { data: tickets } = (await response.json()) as { data: ExpoTicket[] };
      const stale = tokens.filter((_, i) => tickets[i]?.details?.error === 'DeviceNotRegistered').map((t) => t.token);
      if (stale.length > 0) {
        await this.prisma.pushToken.deleteMany({ where: { token: { in: stale } } });
      }
    } catch (error) {
      this.logger.warn(`Expo push error: ${String(error)}`);
    }
  }
}

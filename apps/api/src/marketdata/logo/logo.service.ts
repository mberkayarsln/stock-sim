import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface Logo {
  data: Buffer;
  contentType: string;
}

interface CacheEntry {
  logo: Logo | null;
  expires: number;
}

const HIT_TTL_MS = 24 * 60 * 60 * 1000;
const MISS_TTL_MS = 60 * 60 * 1000;
const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const SOURCE_URL = 'https://financialmodelingprep.com/image-stock';

@Injectable()
export class LogoService {
  private readonly logger = new Logger(LogoService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<Logo | null>>();
  private readonly refreshing = new Set<string>();

  constructor(private readonly prisma: PrismaService) {}

  async getLogo(symbol: string, now = Date.now()): Promise<Logo | null> {
    const sym = symbol.toUpperCase();
    const hit = this.cache.get(sym);
    if (hit && hit.expires > now) {
      return hit.logo;
    }
    const pending = this.inflight.get(sym);
    if (pending) {
      return pending;
    }
    const request = this.load(sym, now).finally(() => this.inflight.delete(sym));
    this.inflight.set(sym, request);
    return request;
  }

  private async load(sym: string, now: number): Promise<Logo | null> {
    const stored = await this.read(sym);
    if (stored) {
      this.cache.set(sym, { logo: stored.logo, expires: now + HIT_TTL_MS });
      if (now - stored.fetchedAt.getTime() > REFRESH_AFTER_MS) void this.refresh(sym, now);
      return stored.logo;
    }
    const logo = await this.fetchLogo(sym);
    this.cache.set(sym, { logo, expires: now + (logo ? HIT_TTL_MS : MISS_TTL_MS) });
    if (logo) await this.write(sym, logo);
    return logo;
  }

  private async refresh(sym: string, now: number): Promise<void> {
    if (this.refreshing.has(sym)) return;
    this.refreshing.add(sym);
    try {
      const logo = await this.fetchLogo(sym);
      if (!logo) return;
      this.cache.set(sym, { logo, expires: now + HIT_TTL_MS });
      await this.write(sym, logo);
    } finally {
      this.refreshing.delete(sym);
    }
  }

  private async read(sym: string): Promise<{ logo: Logo; fetchedAt: Date } | null> {
    try {
      const row = await this.prisma.stockLogo.findUnique({ where: { symbol: sym } });
      return row ? { logo: { data: Buffer.from(row.data), contentType: row.contentType }, fetchedAt: row.fetchedAt } : null;
    } catch (err) {
      this.logger.warn(`Stored logo ${sym} unreadable: ${String(err)}`);
      return null;
    }
  }

  private async write(sym: string, logo: Logo): Promise<void> {
    const data = { data: logo.data, contentType: logo.contentType, fetchedAt: new Date() };
    try {
      await this.prisma.stockLogo.upsert({ where: { symbol: sym }, update: data, create: { symbol: sym, ...data } });
    } catch (err) {
      this.logger.warn(`Logo ${sym} not stored: ${String(err)}`);
    }
  }

  private async fetchLogo(sym: string): Promise<Logo | null> {
    try {
      const response = await fetch(`${SOURCE_URL}/${encodeURIComponent(sym)}.png`);
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.startsWith('image/')) {
        return null;
      }
      return { data: Buffer.from(await response.arrayBuffer()), contentType };
    } catch (err) {
      this.logger.warn(`Logo ${sym} failed: ${String(err)}`);
      return null;
    }
  }
}

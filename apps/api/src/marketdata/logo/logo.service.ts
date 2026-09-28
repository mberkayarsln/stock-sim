import { Injectable, Logger } from '@nestjs/common';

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
const SOURCE_URL = 'https://financialmodelingprep.com/image-stock';

@Injectable()
export class LogoService {
  private readonly logger = new Logger(LogoService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<Logo | null>>();

  async getLogo(symbol: string): Promise<Logo | null> {
    const sym = symbol.toUpperCase();
    const hit = this.cache.get(sym);
    if (hit && hit.expires > Date.now()) {
      return hit.logo;
    }
    const pending = this.inflight.get(sym);
    if (pending) {
      return pending;
    }
    const request = this.fetchLogo(sym).finally(() => this.inflight.delete(sym));
    this.inflight.set(sym, request);
    return request;
  }

  private async fetchLogo(sym: string): Promise<Logo | null> {
    try {
      const response = await fetch(`${SOURCE_URL}/${encodeURIComponent(sym)}.png`);
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.startsWith('image/')) {
        this.cache.set(sym, { logo: null, expires: Date.now() + MISS_TTL_MS });
        return null;
      }
      const logo = { data: Buffer.from(await response.arrayBuffer()), contentType };
      this.cache.set(sym, { logo, expires: Date.now() + HIT_TTL_MS });
      return logo;
    } catch (err) {
      this.logger.warn(`Logo ${sym} failed: ${String(err)}`);
      return null;
    }
  }
}

import { Inject, Injectable, Logger } from '@nestjs/common';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SymbolId } from '../domain/symbol-id';
import { ASSET_SOURCE, AssetSource } from './asset-source.port';

export interface CatalogSyncResult {
  fetched: number;
  added: number;
  skipped: number;
}

const CHUNK_SIZE = 1000;

@Injectable()
export class InstrumentCatalogService {
  private readonly logger = new Logger(InstrumentCatalogService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ASSET_SOURCE) private readonly source: AssetSource,
  ) {}

  async sync(): Promise<CatalogSyncResult> {
    const assets = await this.source.listActiveUsEquities();
    this.logger.log(`Fetched ${assets.length} assets`);

    const existing = await this.prisma.instrument.findMany({
      select: { exchange: true, symbol: true },
    });
    const existingKeys = new Set(existing.map((e) => SymbolId.of(e.exchange, e.symbol).key()));

    const seen = new Set<string>();
    const toCreate: Prisma.InstrumentCreateManyInput[] = [];
    for (const asset of assets) {
      const id = SymbolId.of(asset.exchange, asset.symbol);
      const key = id.key();
      if (existingKeys.has(key) || seen.has(key)) {
        continue;
      }
      seen.add(key);
      toCreate.push({
        exchange: id.exchange,
        symbol: id.symbol,
        type: asset.type,
        currency: Currency.USD,
        name: asset.name,
      });
    }

    let added = 0;
    for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
      const chunk = toCreate.slice(i, i + CHUNK_SIZE);
      const result = await this.prisma.instrument.createMany({ data: chunk, skipDuplicates: true });
      added += result.count;
    }

    const skipped = assets.length - added;
    this.logger.log(`Catalog sync done: added ${added}, skipped ${skipped}`);
    return { fetched: assets.length, added, skipped };
  }
}

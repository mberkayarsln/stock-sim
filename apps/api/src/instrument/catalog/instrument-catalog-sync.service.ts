import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Currency } from '../../common/money/currency.enum';
import {
  ASSET_SOURCE,
  AssetRecord,
  AssetSource,
} from '../../marketdata/assets/asset-source.interface';
import { InstrumentType } from '../domain/instrument-type.enum';
import { SymbolId } from '../domain/symbol-id';
import { InstrumentSpec } from '../instrument.mapper';
import { toMic } from './exchange-mic.map';
import { InstrumentCatalogWriter } from './instrument-catalog-writer';

@Injectable()
export class InstrumentCatalogSyncService {
  private readonly logger = new Logger(InstrumentCatalogSyncService.name);

  constructor(
    @Inject(ASSET_SOURCE) private readonly assetSource: AssetSource,
    private readonly writer: InstrumentCatalogWriter,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  async handleScheduledSync(): Promise<void> {
    await this.sync();
  }

  async sync(): Promise<number> {
    const assets = await this.assetSource.listTradableEquities();
    const specs = assets.map((asset) => this.toSpec(asset));
    const written = await this.writer.write(specs);
    this.logger.log(
      `Catalog sync: ${assets.length} assets fetched, ${written} new instruments written`,
    );
    return written;
  }

  private toSpec(asset: AssetRecord): InstrumentSpec {
    const mic = toMic(asset.exchange);
    if (!mic) {
      this.logger.warn(
        `Unknown exchange "${asset.exchange}" for ${asset.symbol}, using raw value`,
      );
    }
    return {
      symbolId: SymbolId.of(mic ?? asset.exchange, asset.symbol),
      type: InstrumentType.STOCK,
      currency: Currency.USD,
      name: asset.name,
    };
  }
}

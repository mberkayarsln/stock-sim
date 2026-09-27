import { Injectable, Logger } from '@nestjs/common';
import { AppConfig } from '../../config/app-config';
import { InstrumentType } from '../domain/instrument-type.enum';
import { AssetRecord, AssetSource } from './asset-source.port';

interface AlpacaAsset {
  class: string;
  exchange: string;
  symbol: string;
  name: string;
  status: string;
  tradable: boolean;
}

@Injectable()
export class AlpacaAssetSource implements AssetSource {
  private readonly logger = new Logger(AlpacaAssetSource.name);

  constructor(private readonly config: AppConfig) {}

  async listActiveUsEquities(): Promise<AssetRecord[]> {
    const url = `${this.config.ALPACA_TRADING_URL}/v2/assets?status=active&asset_class=us_equity`;
    const response = await fetch(url, {
      headers: {
        'APCA-API-KEY-ID': this.config.ALPACA_KEY_ID,
        'APCA-API-SECRET-KEY': this.config.ALPACA_SECRET_KEY,
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Alpaca assets request failed (${response.status}): ${body}`);
    }

    const assets = (await response.json()) as AlpacaAsset[];
    return assets
      .filter((a) => a.tradable && a.status === 'active' && a.symbol && a.exchange)
      .map((a) => ({
        exchange: a.exchange,
        symbol: a.symbol,
        name: a.name ?? a.symbol,
        type: this.classify(a.name),
      }));
  }

  private classify(name: string | undefined): InstrumentType {
    return name && /\bETF\b/i.test(name) ? InstrumentType.ETF : InstrumentType.STOCK;
  }
}

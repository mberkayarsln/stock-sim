import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AssetRecord, AssetSource } from './asset-source.interface';

interface AlpacaAsset {
  symbol: string;
  name: string;
  exchange: string;
  status: string;
  tradable: boolean;
  class: string;
}

@Injectable()
export class AlpacaAssetSource implements AssetSource {
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('ALPACA_TRADING_URL');
    this.headers = {
      'APCA-API-KEY-ID': config.getOrThrow<string>('ALPACA_KEY_ID'),
      'APCA-API-SECRET-KEY': config.getOrThrow<string>('ALPACA_SECRET_KEY'),
    };
  }

  async listTradableEquities(): Promise<AssetRecord[]> {
    const url = `${this.baseUrl}/v2/assets?status=active&asset_class=us_equity`;
    const response = await fetch(url, { headers: this.headers });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Alpaca assets request failed ${response.status}: ${body.slice(0, 200)}`,
      );
    }
    const assets = (await response.json()) as AlpacaAsset[];
    return assets
      .filter((a) => a.tradable && a.status === 'active')
      .map((a) => ({
        exchange: a.exchange,
        symbol: a.symbol,
        name: a.name,
      }));
  }
}

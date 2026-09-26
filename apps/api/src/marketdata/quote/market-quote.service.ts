import { Inject, Injectable, Logger } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { SymbolId } from '../../instrument/domain/symbol-id';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
} from '../provider/market-data-provider.interface';

export interface QuoteChange {
  price: Decimal;
  at: Date;
  change: Decimal | null;
  changePercent: Decimal | null;
}

const DAILY_LOOKBACK_MS = 8 * 24 * 60 * 60 * 1000;

@Injectable()
export class MarketQuoteService {
  private readonly logger = new Logger(MarketQuoteService.name);

  constructor(
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
  ) {}

  async getQuoteChange(symbolId: SymbolId): Promise<QuoteChange | null> {
    let quote;
    try {
      quote = await this.provider.getQuote(symbolId);
    } catch (error) {
      this.logger.warn(`Quote failed for ${symbolId.key}: ${String(error)}`);
      return null;
    }

    const prevClose = await this.previousClose(symbolId);
    let change: Decimal | null = null;
    let changePercent: Decimal | null = null;
    if (prevClose && !prevClose.isZero()) {
      change = quote.price.minus(prevClose);
      changePercent = change.div(prevClose).times(100);
    }
    return { price: quote.price, at: quote.at, change, changePercent };
  }

  async getQuoteChanges(
    symbolIds: SymbolId[],
  ): Promise<Map<string, QuoteChange>> {
    const result = new Map<string, QuoteChange>();
    await Promise.all(
      symbolIds.map(async (symbolId) => {
        const qc = await this.getQuoteChange(symbolId);
        if (qc) {
          result.set(symbolId.key, qc);
        }
      }),
    );
    return result;
  }

  private async previousClose(symbolId: SymbolId): Promise<Decimal | null> {
    try {
      const bars = await this.provider.getCandles(
        symbolId,
        new Date(Date.now() - DAILY_LOOKBACK_MS),
        new Date(),
        '1Day',
      );
      if (bars.length === 0) {
        return null;
      }
      const prev = bars.length >= 2 ? bars[bars.length - 2] : bars[bars.length - 1];
      return prev.close;
    } catch (error) {
      this.logger.warn(
        `Previous close failed for ${symbolId.key}: ${String(error)}`,
      );
      return null;
    }
  }
}

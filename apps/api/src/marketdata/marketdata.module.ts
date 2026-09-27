import { Module } from '@nestjs/common';
import { PriceCache } from './price-cache';
import { AlpacaRealtimeProvider } from './provider/alpaca-realtime.provider';
import { MARKET_DATA_PROVIDER } from './provider/market-data-provider.interface';

@Module({
  providers: [
    PriceCache,
    AlpacaRealtimeProvider,
    { provide: MARKET_DATA_PROVIDER, useExisting: AlpacaRealtimeProvider },
  ],
  exports: [PriceCache, MARKET_DATA_PROVIDER],
})
export class MarketDataModule {}

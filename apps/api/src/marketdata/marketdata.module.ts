import { Module } from '@nestjs/common';
import { PriceCache } from './price-cache';
import { MarketQuoteService } from './market-quote.service';
import { MarketCandlesService } from './market-candles.service';
import { MarketController } from './market.controller';
import { AlpacaRealtimeProvider } from './provider/alpaca-realtime.provider';
import { MARKET_DATA_PROVIDER } from './provider/market-data-provider.interface';
import { PriceGateway } from './gateway/price.gateway';
import { SubscriptionRegistry } from './gateway/subscription.registry';
import { LogoService } from './logo/logo.service';
import { MarketSubscriptions } from './market-subscriptions.service';
import { StockOverflowPoller } from './stock-overflow.poller';
import { LogoController } from './logo/logo.controller';
import { AlpacaOptionsClient } from './options/alpaca-options.client';
import { OptionMarketService } from './options/option-market.service';
import { OptionQuoteCache } from './options/option-quote-cache';
import { AlpacaOptionsStream } from './options/alpaca-options.stream';

@Module({
  controllers: [MarketController, LogoController],
  providers: [
    LogoService,
    PriceCache,
    MarketQuoteService,
    MarketCandlesService,
    SubscriptionRegistry,
    MarketSubscriptions,
    StockOverflowPoller,
    PriceGateway,
    AlpacaRealtimeProvider,
    AlpacaOptionsClient,
    OptionMarketService,
    OptionQuoteCache,
    AlpacaOptionsStream,
    { provide: MARKET_DATA_PROVIDER, useExisting: AlpacaRealtimeProvider },
  ],
  exports: [PriceCache, OptionQuoteCache, MarketQuoteService, MarketCandlesService, MarketSubscriptions, MARKET_DATA_PROVIDER, OptionMarketService],
})
export class MarketDataModule {}

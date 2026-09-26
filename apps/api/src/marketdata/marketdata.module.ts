import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserModule } from '../user/user.module';
import { MARKET_DATA_PROVIDER } from './provider/market-data-provider.interface';
import { MockMarketDataProvider } from './provider/mock-market-data.provider';
import { AlpacaMarketDataProvider } from './provider/alpaca-market-data.provider';
import { MARKET_CALENDAR } from './calendar/market-calendar.interface';
import { UsMarketCalendar } from './calendar/us-market-calendar';
import { ASSET_SOURCE } from './assets/asset-source.interface';
import { AlpacaAssetSource } from './assets/alpaca-asset-source';
import { NullAssetSource } from './assets/null-asset-source';
import { PriceGateway } from './gateway/price.gateway';
import { GatewaySubscriptionRegistry } from './gateway/gateway-subscription.registry';
import { MarketQuoteService } from './quote/market-quote.service';

@Module({
  imports: [UserModule],
  providers: [
    PriceGateway,
    GatewaySubscriptionRegistry,
    MarketQuoteService,
    {
      provide: MARKET_DATA_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const keyId = config.get<string>('ALPACA_KEY_ID');
        const secret = config.get<string>('ALPACA_SECRET_KEY');
        if (keyId && secret) {
          return new AlpacaMarketDataProvider(config);
        }
        return new MockMarketDataProvider();
      },
    },
    {
      provide: ASSET_SOURCE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const keyId = config.get<string>('ALPACA_KEY_ID');
        const secret = config.get<string>('ALPACA_SECRET_KEY');
        if (keyId && secret) {
          return new AlpacaAssetSource(config);
        }
        return new NullAssetSource();
      },
    },
    { provide: MARKET_CALENDAR, useClass: UsMarketCalendar },
  ],
  exports: [
    MARKET_DATA_PROVIDER,
    MARKET_CALENDAR,
    ASSET_SOURCE,
    MarketQuoteService,
  ],
})
export class MarketDataModule {}

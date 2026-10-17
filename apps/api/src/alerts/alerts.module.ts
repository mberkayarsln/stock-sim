import { Module } from '@nestjs/common';
import { InstrumentModule } from '../instrument/instrument.module';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { PriceAlertBook } from './price-alert-book';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [InstrumentModule, MarketDataModule, BillingModule],
  controllers: [AlertsController],
  providers: [AlertsService, PriceAlertBook],
  exports: [AlertsService],
})
export class AlertsModule {}

import { Module } from '@nestjs/common';
import { InstrumentModule } from '../instrument/instrument.module';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { PriceAlertBook } from './price-alert-book';

@Module({
  imports: [InstrumentModule, MarketDataModule],
  controllers: [AlertsController],
  providers: [AlertsService, PriceAlertBook],
})
export class AlertsModule {}

import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { InstrumentModule } from '../instrument/instrument.module';
import { OptionsController } from './options.controller';

@Module({
  imports: [MarketDataModule, InstrumentModule],
  controllers: [OptionsController],
})
export class OptionsModule {}

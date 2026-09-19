import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { InstrumentService } from './instrument.service';
import { InstrumentCatalogWriter } from './catalog/instrument-catalog-writer';
import { InstrumentCatalogSyncService } from './catalog/instrument-catalog-sync.service';

@Module({
  imports: [MarketDataModule],
  providers: [
    InstrumentService,
    InstrumentCatalogWriter,
    InstrumentCatalogSyncService,
  ],
  exports: [InstrumentService, InstrumentCatalogSyncService],
})
export class InstrumentModule {}

import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { UserModule } from '../user/user.module';
import { InstrumentService } from './instrument.service';
import { InstrumentController } from './instrument.controller';
import { InstrumentCatalogWriter } from './catalog/instrument-catalog-writer';
import { InstrumentCatalogSyncService } from './catalog/instrument-catalog-sync.service';

@Module({
  imports: [MarketDataModule, UserModule],
  controllers: [InstrumentController],
  providers: [
    InstrumentService,
    InstrumentCatalogWriter,
    InstrumentCatalogSyncService,
  ],
  exports: [InstrumentService, InstrumentCatalogSyncService],
})
export class InstrumentModule {}

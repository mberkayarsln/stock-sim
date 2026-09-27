import { Module } from '@nestjs/common';
import { InstrumentController } from './instrument.controller';
import { InstrumentService } from './instrument.service';
import { CatalogAdminController } from './catalog/catalog-admin.controller';
import { InstrumentCatalogService } from './catalog/instrument-catalog.service';
import { AlpacaAssetSource } from './catalog/alpaca-asset-source';
import { ASSET_SOURCE } from './catalog/asset-source.port';

@Module({
  controllers: [InstrumentController, CatalogAdminController],
  providers: [
    InstrumentService,
    InstrumentCatalogService,
    { provide: ASSET_SOURCE, useClass: AlpacaAssetSource },
  ],
  exports: [InstrumentService, InstrumentCatalogService],
})
export class InstrumentModule {}

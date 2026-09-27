import { Controller, Post, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../../common/auth/supabase-auth.guard';
import { CatalogSyncResult, InstrumentCatalogService } from './instrument-catalog.service';

@Controller('admin/catalog')
@UseGuards(SupabaseAuthGuard)
export class CatalogAdminController {
  constructor(private readonly catalog: InstrumentCatalogService) {}

  @Post('sync')
  sync(): Promise<CatalogSyncResult> {
    return this.catalog.sync();
  }
}

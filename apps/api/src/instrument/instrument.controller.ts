import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SEARCH_LIMIT } from '../common/throttle/rate-limits';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { InstrumentService } from './instrument.service';
import { SearchInstrumentsDto } from './dto/search-instruments.dto';
import { InstrumentView } from './instrument.view';

@Controller('instruments')
@UseGuards(SupabaseAuthGuard)
export class InstrumentController {
  constructor(private readonly instruments: InstrumentService) {}

  @Get('search')
  @Throttle(SEARCH_LIMIT)
  search(@Query() query: SearchInstrumentsDto): Promise<InstrumentView[]> {
    return this.instruments.search(query.q, query.limit);
  }

  @Get('lookup')
  lookup(@Query('symbols') symbols?: string): Promise<InstrumentView[]> {
    const list = (symbols ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    return this.instruments.findBySymbols(list);
  }

  @Get(':id')
  findById(@Param('id') id: string): Promise<InstrumentView> {
    return this.instruments.findById(id);
  }
}

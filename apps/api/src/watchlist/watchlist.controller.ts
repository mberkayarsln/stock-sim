import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { InstrumentView } from '../instrument/instrument.view';
import { WatchlistService } from './watchlist.service';
import { AddWatchlistDto } from './dto/add-watchlist.dto';

@Controller('watchlist')
@UseGuards(SupabaseAuthGuard)
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<InstrumentView[]> {
    return this.watchlist.list(user.id!);
  }

  @Post()
  add(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddWatchlistDto): Promise<InstrumentView> {
    return this.watchlist.add(user.id!, dto.instrumentId);
  }

  @Delete(':instrumentId')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('instrumentId') instrumentId: string): Promise<void> {
    await this.watchlist.remove(user.id!, instrumentId);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SupabaseAuthGuard } from '../user/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../user/auth/authenticated-user';
import { WatchlistService } from './watchlist.service';
import { WatchlistItemView } from './watchlist.types';
import { AddWatchlistDto } from './dto/add-watchlist.dto';

@Controller('watchlist')
@UseGuards(SupabaseAuthGuard)
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WatchlistItemView[]> {
    return this.watchlist.list(user.userId);
  }

  @Post()
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddWatchlistDto,
  ): Promise<WatchlistItemView> {
    return this.watchlist.add(user.userId, dto.instrumentId);
  }

  @Delete(':instrumentId')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('instrumentId') instrumentId: string,
  ): Promise<void> {
    await this.watchlist.remove(user.userId, instrumentId);
  }
}

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { Lang, Language } from '../common/i18n/language';
import { EquityBaselines, LeaderboardService, LeaderboardSummary, LeaderboardView } from './leaderboard.service';
import { LeaderboardQueryDto, PERIOD_BY_PARAM } from './dto/leaderboard-query.dto';

@Controller('leaderboard')
@UseGuards(SupabaseAuthGuard)
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get()
  view(@CurrentUser() user: AuthenticatedUser, @Query() query: LeaderboardQueryDto, @Lang() lang: Language): Promise<LeaderboardView> {
    return this.leaderboard.view(user.id!, PERIOD_BY_PARAM[query.period ?? 'week'], lang);
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthenticatedUser): Promise<LeaderboardSummary> {
    return this.leaderboard.summary(user.id!);
  }

  @Get('baselines')
  baselines(@CurrentUser() user: AuthenticatedUser): Promise<EquityBaselines> {
    return this.leaderboard.equityBaselines(user.id!);
  }
}

import { Controller, Get, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../user/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../user/auth/authenticated-user';
import { PortfolioService } from './portfolio.service';
import { PortfolioSummary, PositionView } from './portfolio.types';

@Controller('portfolio')
@UseGuards(SupabaseAuthGuard)
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  @Get()
  getSummary(@CurrentUser() user: AuthenticatedUser): Promise<PortfolioSummary> {
    return this.portfolio.getSummary(user.userId);
  }

  @Get('positions')
  getPositions(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PositionView[]> {
    return this.portfolio.getPositions(user.userId);
  }
}

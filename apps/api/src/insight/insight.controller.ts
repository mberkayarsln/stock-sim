import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { STRICT_LIMIT } from '../common/throttle/rate-limits';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { Lang, Language } from '../common/i18n/language';
import { InsightService } from './insight.service';
import { InsightView } from './insight.types';

@Controller('insight')
@UseGuards(SupabaseAuthGuard)
export class InsightController {
  constructor(private readonly insights: InsightService) {}

  @Get(':symbol')
  @Throttle(STRICT_LIMIT)
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('symbol') symbol: string,
    @Lang() lang: Language,
    @Res({ passthrough: true }) res: Response,
  ): Promise<InsightView | undefined> {
    const view = await this.insights.getInsight(user.id!, symbol, lang);
    if (!view) {
      res.status(204);
      return undefined;
    }
    return view;
  }
}

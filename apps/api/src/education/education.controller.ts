import { Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { EducationService, OverviewView } from './education.service';
import { Lang, Language } from '../common/i18n/language';
import { TipsService, TipView } from './tips.service';
import { TipQueryDto } from './dto/tip-query.dto';

@Controller('education')
@UseGuards(SupabaseAuthGuard)
export class EducationController {
  constructor(
    private readonly education: EducationService,
    private readonly tips: TipsService,
  ) {}

  @Get('tips')
  async tip(@CurrentUser() user: AuthenticatedUser, @Query() query: TipQueryDto, @Lang() lang: Language): Promise<{ tip: TipView | null }> {
    return { tip: await this.tips.next(user.id!, query.screen, lang) };
  }

  @Post('tips/:id/dismiss')
  @HttpCode(204)
  async dismissTip(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    await this.tips.dismiss(user.id!, id);
  }

  @Get('overview')
  overview(@CurrentUser() user: AuthenticatedUser, @Lang() lang: Language): Promise<OverviewView> {
    return this.education.getOverview(user.id!, lang);
  }

  @Get('lessons/:id')
  lesson(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Lang() lang: Language) {
    return this.education.getLesson(user.id!, id, lang);
  }

  @Post('lessons/:id/complete')
  complete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.education.complete(user.id!, id);
  }

  @Post('lessons/:id/task-complete')
  completeTask(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.education.completeTask(user.id!, id);
  }
}

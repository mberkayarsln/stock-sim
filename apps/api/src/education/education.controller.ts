import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { EducationService, OverviewView } from './education.service';
import { Lang, Language } from '../common/i18n/language';

@Controller('education')
@UseGuards(SupabaseAuthGuard)
export class EducationController {
  constructor(private readonly education: EducationService) {}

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

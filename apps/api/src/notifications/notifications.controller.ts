import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { NotificationsService } from './notifications.service';
import { NotificationView } from './notification.view';
import { Lang, Language } from '../common/i18n/language';
import { PushService } from './push.service';
import { PushTokenDto } from './dto/push-token.dto';

@Controller('notifications')
@UseGuards(SupabaseAuthGuard)
export class NotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Lang() lang: Language): Promise<NotificationView[]> {
    return this.notifications.list(user.id!, lang);
  }

  @Post('push-token')
  @HttpCode(204)
  async registerPushToken(@CurrentUser() user: AuthenticatedUser, @Body() dto: PushTokenDto, @Lang() lang: Language): Promise<void> {
    await this.push.register(user.id!, dto.token, lang);
  }

  @Delete('push-token')
  @HttpCode(204)
  async unregisterPushToken(@CurrentUser() user: AuthenticatedUser, @Body() dto: PushTokenDto): Promise<void> {
    await this.push.unregister(user.id!, dto.token);
  }

  @Post('read-all')
  @HttpCode(204)
  async markAllRead(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.notifications.markAllRead(user.id!);
  }

  @Post(':id/read')
  @HttpCode(204)
  async markRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    await this.notifications.markRead(user.id!, id);
  }
}

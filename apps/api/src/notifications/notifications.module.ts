import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsListener } from './notifications.listener';
import { UserEventsGateway } from './user-events.gateway';
import { PushService } from './push.service';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsListener, UserEventsGateway, PushService],
  exports: [NotificationsService],
})
export class NotificationsModule {}

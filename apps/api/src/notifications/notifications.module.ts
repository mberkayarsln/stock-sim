import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsListener } from './notifications.listener';
import { UserEventsGateway } from './user-events.gateway';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsListener, UserEventsGateway],
  exports: [NotificationsService],
})
export class NotificationsModule {}

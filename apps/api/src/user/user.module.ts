import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserService } from './user.service';
import { UserContextInterceptor } from './user-context.interceptor';
import { ProfileController } from './profile.controller';

@Global()
@Module({
  controllers: [ProfileController],
  providers: [UserService, { provide: APP_INTERCEPTOR, useClass: UserContextInterceptor }],
  exports: [UserService],
})
export class UserModule {}

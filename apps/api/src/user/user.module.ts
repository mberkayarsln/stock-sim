import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserService } from './user.service';
import { UserContextInterceptor } from './user-context.interceptor';

@Global()
@Module({
  providers: [UserService, { provide: APP_INTERCEPTOR, useClass: UserContextInterceptor }],
  exports: [UserService],
})
export class UserModule {}

import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { UserService } from './user.service';
import { UserContextInterceptor } from './user-context.interceptor';
import { ProfileController } from './profile.controller';
import { AppleTokenRevoker } from './apple-token-revoker';

@Global()
@Module({
  controllers: [ProfileController],
  providers: [UserService, AppleTokenRevoker, { provide: APP_INTERCEPTOR, useClass: UserContextInterceptor }],
  exports: [UserService],
})
export class UserModule {}

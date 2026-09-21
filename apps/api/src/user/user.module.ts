import { Module } from '@nestjs/common';
import { IdentityBridgeService } from './auth/identity-bridge.service';
import { SupabaseTokenVerifier } from './auth/supabase-token-verifier';
import { SupabaseAuthGuard } from './auth/supabase-auth.guard';
import { UserService } from './user.service';
import { ACCOUNT_CASH_PORT } from './account/account-cash.port';
import { AccountCashService } from './account/account-cash.service';

@Module({
  providers: [
    IdentityBridgeService,
    SupabaseTokenVerifier,
    SupabaseAuthGuard,
    UserService,
    { provide: ACCOUNT_CASH_PORT, useClass: AccountCashService },
  ],
  exports: [
    UserService,
    IdentityBridgeService,
    SupabaseTokenVerifier,
    SupabaseAuthGuard,
    ACCOUNT_CASH_PORT,
  ],
})
export class UserModule {}

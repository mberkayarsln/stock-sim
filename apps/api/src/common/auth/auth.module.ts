import { Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SupabaseStrategy } from './supabase.strategy';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { SupabaseTokenVerifier } from './supabase-token.verifier';

@Global()
@Module({
  imports: [PassportModule],
  providers: [SupabaseStrategy, SupabaseAuthGuard, SupabaseTokenVerifier],
  exports: [SupabaseAuthGuard, SupabaseTokenVerifier],
})
export class AuthModule {}

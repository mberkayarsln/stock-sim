import { Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { SupabaseStrategy } from './supabase.strategy';
import { SupabaseAuthGuard } from './supabase-auth.guard';

@Global()
@Module({
  imports: [PassportModule],
  providers: [SupabaseStrategy, SupabaseAuthGuard],
  exports: [SupabaseAuthGuard],
})
export class AuthModule {}

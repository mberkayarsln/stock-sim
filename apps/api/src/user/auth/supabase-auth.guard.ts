import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { IdentityBridgeService } from './identity-bridge.service';
import { SupabaseTokenVerifier } from './supabase-token-verifier';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly verifier: SupabaseTokenVerifier,
    private readonly identityBridge: IdentityBridgeService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request.headers?.authorization);
    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }
    const claims = await this.verifier.verify(token);
    request.user = await this.identityBridge.resolve(
      claims.supabaseId,
      claims.email,
    );
    return true;
  }

  private extractToken(header?: string): string | null {
    if (!header) {
      return null;
    }
    const [scheme, value] = header.split(' ');
    return scheme === 'Bearer' && value ? value : null;
  }
}

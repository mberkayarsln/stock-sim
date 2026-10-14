import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { AppConfig } from '../../config/app-config';
import { AuthenticatedUser } from './authenticated-user';
import { identityFromClaims, SupabaseUserMetadata } from './identity';

interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  is_anonymous?: boolean;
  user_metadata?: SupabaseUserMetadata;
}

@Injectable()
export class SupabaseStrategy extends PassportStrategy(Strategy, 'supabase') {
  constructor(config: AppConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: config.SUPABASE_JWKS_URI,
        cache: true,
        rateLimit: true,
      }),
      issuer: config.SUPABASE_JWT_ISSUER,
      audience: config.SUPABASE_JWT_AUD,
      algorithms: ['RS256', 'ES256'],
    });
  }

  validate(payload: SupabaseJwtPayload): AuthenticatedUser {
    const guest = payload.is_anonymous === true;
    if (!payload.sub || (!payload.email && !guest)) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return identityFromClaims(payload.sub, payload.email || null, payload.user_metadata, guest);
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { AppConfig } from '../../config/app-config';
import { AuthenticatedUser } from './authenticated-user';

interface SupabaseJwtPayload {
  sub: string;
  email?: string;
  user_metadata?: {
    name?: string;
    full_name?: string;
    given_name?: string;
    family_name?: string;
  };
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
    if (!payload.sub || !payload.email) {
      throw new UnauthorizedException('Invalid token payload');
    }
    const meta = payload.user_metadata ?? {};
    let firstName = meta.given_name;
    let lastName = meta.family_name;
    const fullName = meta.name ?? meta.full_name;
    if (!firstName && fullName) {
      const parts = fullName.trim().split(/\s+/);
      firstName = parts[0];
      lastName = parts.slice(1).join(' ') || undefined;
    }
    return { supabaseId: payload.sub, email: payload.email, firstName, lastName };
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import jwksClient, { JwksClient } from 'jwks-rsa';
import { AppConfig } from '../../config/app-config';
import { AuthenticatedUser } from './authenticated-user';
import { identityFromClaims, SupabaseUserMetadata } from './identity';

@Injectable()
export class SupabaseTokenVerifier {
  private readonly jwks: JwksClient;

  constructor(private readonly config: AppConfig) {
    this.jwks = jwksClient({
      jwksUri: config.SUPABASE_JWKS_URI,
      cache: true,
      rateLimit: true,
    });
  }

  async verify(token: string): Promise<AuthenticatedUser> {
    const payload = await new Promise<jwt.JwtPayload>((resolve, reject) => {
      jwt.verify(
        token,
        (header, callback) => {
          this.jwks
            .getSigningKey(header.kid)
            .then((key) => callback(null, key.getPublicKey()))
            .catch((err) => callback(err as Error));
        },
        {
          issuer: this.config.SUPABASE_JWT_ISSUER,
          audience: this.config.SUPABASE_JWT_AUD,
          algorithms: ['RS256', 'ES256'],
        },
        (err, decoded) => {
          if (err || !decoded || typeof decoded === 'string') {
            reject(new UnauthorizedException('Invalid token'));
            return;
          }
          resolve(decoded);
        },
      );
    });

    const guest = payload.is_anonymous === true;
    if (!payload.sub || (!payload.email && !guest)) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return identityFromClaims(
      payload.sub,
      (payload.email as string | undefined) || null,
      payload.user_metadata as SupabaseUserMetadata | undefined,
      guest,
    );
  }
}

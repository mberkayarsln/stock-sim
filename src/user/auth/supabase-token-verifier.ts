import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { JwksClient } from 'jwks-rsa';

export interface SupabaseClaims {
  supabaseId: string;
  email: string;
}

@Injectable()
export class SupabaseTokenVerifier {
  private readonly issuer: string;
  private readonly audience: string;
  private readonly jwks: JwksClient;

  constructor(config: ConfigService) {
    this.issuer = config.getOrThrow<string>('SUPABASE_JWT_ISSUER');
    this.audience = config.getOrThrow<string>('SUPABASE_JWT_AUD');
    this.jwks = new JwksClient({
      jwksUri: config.getOrThrow<string>('SUPABASE_JWKS_URI'),
      cache: true,
      rateLimit: true,
    });
  }

  async verify(token: string): Promise<SupabaseClaims> {
    const payload = await new Promise<jwt.JwtPayload>((resolve, reject) => {
      jwt.verify(
        token,
        (header, callback) => this.resolveKey(header, callback),
        {
          issuer: this.issuer,
          audience: this.audience,
          algorithms: ['RS256', 'ES256'],
        },
        (error, decoded) => {
          if (error || !decoded || typeof decoded === 'string') {
            reject(new UnauthorizedException('Invalid token'));
            return;
          }
          resolve(decoded as jwt.JwtPayload);
        },
      );
    });

    if (!payload.sub || !payload.email) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return { supabaseId: payload.sub, email: payload.email as string };
  }

  private resolveKey(
    header: jwt.JwtHeader,
    callback: (err: Error | null, key?: string) => void,
  ): void {
    this.jwks.getSigningKey(header.kid, (error, key) => {
      if (error || !key) {
        callback(error ?? new Error('Signing key not found'));
        return;
      }
      callback(null, key.getPublicKey());
    });
  }
}

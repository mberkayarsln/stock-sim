import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { AppConfig } from '../config/app-config';

const APPLE_AUDIENCE = 'https://appleid.apple.com';
const TOKEN_URL = 'https://appleid.apple.com/auth/token';
const REVOKE_URL = 'https://appleid.apple.com/auth/revoke';

export function applePrivateKeyPem(raw: string): string {
  const text = raw.replace(/\\n/g, '\n').trim();
  if (text.includes('-----BEGIN')) {
    return text;
  }
  const body = text.replace(/\s+/g, '');
  const lines = body.match(/.{1,64}/g) ?? [];
  return ['-----BEGIN PRIVATE KEY-----', ...lines, '-----END PRIVATE KEY-----'].join('\n');
}

interface AppleTokenResponse {
  refresh_token?: string;
  access_token?: string;
}

@Injectable()
export class AppleTokenRevoker {
  constructor(private readonly config: AppConfig) {}

  get configured(): boolean {
    return !!(this.config.APPLE_TEAM_ID && this.config.APPLE_KEY_ID && this.config.APPLE_PRIVATE_KEY && this.config.APPLE_CLIENT_ID);
  }

  async revokeWithAuthorizationCode(code: string): Promise<void> {
    const clientId = this.config.APPLE_CLIENT_ID;
    const clientSecret = this.clientSecret();

    const tokenResponse = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, grant_type: 'authorization_code' }),
    });
    if (!tokenResponse.ok) {
      throw new Error(`Apple token exchange failed with ${tokenResponse.status}`);
    }
    const tokens = (await tokenResponse.json()) as AppleTokenResponse;
    const token = tokens.refresh_token ?? tokens.access_token;
    if (!token) {
      throw new Error('Apple token exchange returned no token');
    }

    const revokeResponse = await fetch(REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        token,
        token_type_hint: tokens.refresh_token ? 'refresh_token' : 'access_token',
      }),
    });
    if (!revokeResponse.ok) {
      throw new Error(`Apple token revocation failed with ${revokeResponse.status}`);
    }
  }

  private clientSecret(): string {
    const key = applePrivateKeyPem(this.config.APPLE_PRIVATE_KEY!);
    return jwt.sign({}, key, {
      algorithm: 'ES256',
      keyid: this.config.APPLE_KEY_ID,
      issuer: this.config.APPLE_TEAM_ID,
      audience: APPLE_AUDIENCE,
      subject: this.config.APPLE_CLIENT_ID,
      expiresIn: '5m',
    });
  }
}

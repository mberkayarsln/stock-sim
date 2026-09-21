import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { SupabaseTokenVerifier } from './supabase-token-verifier';

jest.mock('jwks-rsa', () => ({
  JwksClient: jest.fn().mockImplementation(() => ({
    getSigningKey: (_kid: string, cb: any) =>
      cb(null, { getPublicKey: () => 'PUBLIC_KEY' }),
  })),
}));

jest.mock('jsonwebtoken', () => ({
  verify: jest.fn(),
}));

const config = {
  getOrThrow: (key: string) => {
    const map: Record<string, string> = {
      SUPABASE_JWT_ISSUER: 'https://ref.supabase.co/auth/v1',
      SUPABASE_JWT_AUD: 'authenticated',
      SUPABASE_JWKS_URI: 'https://ref.supabase.co/auth/v1/jwks',
    };
    return map[key];
  },
} as unknown as ConfigService;

describe('SupabaseTokenVerifier', () => {
  it('returns claims for a valid token', async () => {
    (jwt.verify as unknown as jest.Mock).mockImplementation(
      (_t, _k, _o, cb) => cb(null, { sub: 's1', email: 'a@b.com' }),
    );
    const verifier = new SupabaseTokenVerifier(config);
    const claims = await verifier.verify('tok');
    expect(claims).toEqual({ supabaseId: 's1', email: 'a@b.com' });
  });

  it('rejects when jwt verification fails', async () => {
    (jwt.verify as unknown as jest.Mock).mockImplementation(
      (_t, _k, _o, cb) => cb(new Error('expired')),
    );
    const verifier = new SupabaseTokenVerifier(config);
    await expect(verifier.verify('tok')).rejects.toThrow('Invalid token');
  });

  it('rejects a token missing sub or email', async () => {
    (jwt.verify as unknown as jest.Mock).mockImplementation(
      (_t, _k, _o, cb) => cb(null, { sub: 's1' }),
    );
    const verifier = new SupabaseTokenVerifier(config);
    await expect(verifier.verify('tok')).rejects.toThrow('payload');
  });
});

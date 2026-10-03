import { generateKeyPairSync } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { AppConfig } from '../config/app-config';
import { AppleTokenRevoker, applePrivateKeyPem } from './apple-token-revoker';

describe('AppleTokenRevoker', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const config = Object.assign(new AppConfig(), {
    APPLE_TEAM_ID: 'TEAM123',
    APPLE_KEY_ID: 'KEY123',
    APPLE_PRIVATE_KEY: pem.replace(/\n/g, '\\n'),
    APPLE_CLIENT_ID: 'com.stocksim.app',
  });

  it('exchanges the code and revokes the refresh token with a signed client secret', async () => {
    const calls: { url: string; body: URLSearchParams }[] = [];
    global.fetch = jest.fn(async (url: string, init: { body: URLSearchParams }) => {
      calls.push({ url, body: init.body });
      return url.endsWith('/auth/token')
        ? { ok: true, status: 200, json: async () => ({ refresh_token: 'rt-1', access_token: 'at-1' }) }
        : { ok: true, status: 200 };
    }) as unknown as typeof fetch;

    await new AppleTokenRevoker(config).revokeWithAuthorizationCode('code-1');

    expect(calls.map((c) => c.url)).toEqual(['https://appleid.apple.com/auth/token', 'https://appleid.apple.com/auth/revoke']);
    expect(calls[0].body.get('code')).toBe('code-1');
    expect(calls[1].body.get('token')).toBe('rt-1');
    expect(calls[1].body.get('token_type_hint')).toBe('refresh_token');

    const secret = calls[0].body.get('client_secret')!;
    const decoded = jwt.verify(secret, publicKey.export({ type: 'spki', format: 'pem' }).toString(), { complete: true });
    expect(decoded.header).toMatchObject({ alg: 'ES256', kid: 'KEY123' });
    expect(decoded.payload).toMatchObject({ iss: 'TEAM123', sub: 'com.stocksim.app', aud: 'https://appleid.apple.com' });
  });

  it('fails when Apple rejects the code', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 400 })) as unknown as typeof fetch;
    await expect(new AppleTokenRevoker(config).revokeWithAuthorizationCode('bad')).rejects.toThrow('400');
  });

  it('accepts the key with or without PEM armour', () => {
    const body = pem.split('\n').filter((l) => l && !l.startsWith('-----')).join('');
    expect(applePrivateKeyPem(body).trim()).toBe(pem.trim());
    expect(applePrivateKeyPem(pem.replace(/\n/g, '\\n')).trim()).toBe(pem.trim());
  });
});

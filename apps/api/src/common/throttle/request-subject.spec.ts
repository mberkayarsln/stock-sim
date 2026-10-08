import { tokenSubject } from './request-subject';

const token = (claims: object) =>
  `Bearer h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;

describe('tokenSubject', () => {
  it('reads the subject from a bearer token', () => {
    expect(tokenSubject(token({ sub: 'abc' }))).toBe('abc');
  });

  it('ignores missing or malformed tokens', () => {
    expect(tokenSubject(undefined)).toBeUndefined();
    expect(tokenSubject('Basic xyz')).toBeUndefined();
    expect(tokenSubject('Bearer not-a-jwt')).toBeUndefined();
    expect(tokenSubject('Bearer a.%%%.c')).toBeUndefined();
    expect(tokenSubject(token({ sub: 42 }))).toBeUndefined();
  });
});

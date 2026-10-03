import { identityFromClaims } from './identity';

describe('identityFromClaims', () => {
  it('prefers separate given and family names', () => {
    expect(identityFromClaims('s', 'a@b.c', { given_name: 'Mehmet Berkay', family_name: 'Arslan', full_name: 'x y' })).toMatchObject({
      firstName: 'Mehmet Berkay',
      lastName: 'Arslan',
    });
  });

  it('splits a full name so the last word is the surname', () => {
    expect(identityFromClaims('s', 'a@b.c', { full_name: 'Mehmet Berkay Arslan' })).toMatchObject({
      firstName: 'Mehmet Berkay',
      lastName: 'Arslan',
    });
    expect(identityFromClaims('s', 'a@b.c', { name: 'Ece' })).toMatchObject({ firstName: 'Ece', lastName: undefined });
  });

  it('leaves names empty when the token has none', () => {
    expect(identityFromClaims('s', 'a@b.c')).toEqual({ supabaseId: 's', email: 'a@b.c', firstName: undefined, lastName: undefined });
  });
});

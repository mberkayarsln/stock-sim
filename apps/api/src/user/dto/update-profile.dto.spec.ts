import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateProfileDto } from './update-profile.dto';

const errors = (input: object) => validateSync(plainToInstance(UpdateProfileDto, input)).map((e) => e.property);

describe('UpdateProfileDto', () => {
  it('accepts names with letters, spaces, hyphens and apostrophes', () => {
    expect(errors({ firstName: 'Mehmet Berkay', lastName: 'Arslan' })).toEqual([]);
    expect(errors({ firstName: 'Ayşe-Gül', lastName: "O'Neil" })).toEqual([]);
  });

  it('rejects digits and symbols', () => {
    expect(errors({ firstName: 'B3rkay' })).toEqual(['firstName']);
    expect(errors({ lastName: '@rslan' })).toEqual(['lastName']);
  });

  it('accepts nicknames of 3 to 20 letters, digits or underscores', () => {
    expect(errors({ nickname: 'yatirimci_ali' })).toEqual([]);
    expect(errors({ nickname: 'boğa42' })).toEqual([]);
    expect(errors({ nickname: null })).toEqual([]);
  });

  it('rejects short, long or symbol nicknames', () => {
    expect(errors({ nickname: 'ab' })).toEqual(['nickname']);
    expect(errors({ nickname: 'a'.repeat(21) })).toEqual(['nickname']);
    expect(errors({ nickname: 'ali veli' })).toEqual(['nickname']);
    expect(errors({ nickname: 'ali.veli' })).toEqual(['nickname']);
  });

  it('accepts only the offered avatars and allows clearing', () => {
    expect(errors({ avatar: 'bull' })).toEqual([]);
    expect(errors({ avatar: null })).toEqual([]);
    expect(errors({ avatar: 'unicorn' })).toEqual(['avatar']);
    expect(errors({ avatar: 'https://example.com/me.png' })).toEqual(['avatar']);
  });
});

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
});

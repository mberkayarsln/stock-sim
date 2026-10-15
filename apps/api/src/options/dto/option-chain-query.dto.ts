import { Transform } from 'class-transformer';
import { IsIn, Matches } from 'class-validator';

export class OptionChainQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  expiration!: string;

  @IsIn(['call', 'put'])
  @Transform(({ value }) => (typeof value === 'string' ? value.toLowerCase() : value))
  type!: 'call' | 'put';
}

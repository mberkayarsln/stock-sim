import { IsDecimal, IsIn, IsUUID } from 'class-validator';

export class CreateAlertDto {
  @IsUUID()
  instrumentId!: string;

  @IsIn(['ABOVE', 'BELOW'])
  direction!: 'ABOVE' | 'BELOW';

  @IsDecimal({ decimal_digits: '0,8' })
  targetPrice!: string;
}

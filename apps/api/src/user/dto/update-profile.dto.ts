import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ɏ]+(?:[ '’.-][A-Za-zÀ-ÖØ-öø-ɏ]+)*\.?$/;

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Matches(NAME_PATTERN)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Matches(NAME_PATTERN)
  lastName?: string;

  @IsOptional()
  @IsBoolean()
  notifyOrders?: boolean;

  @IsOptional()
  @IsBoolean()
  notifyPriceAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  showTips?: boolean;
}

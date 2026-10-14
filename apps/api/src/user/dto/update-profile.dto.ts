import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { AVATARS } from '../avatars';

export const NICKNAME_PATTERN = /^[\p{L}\p{N}_]{3,20}$/u;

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

  @IsOptional()
  @IsString()
  @Matches(NICKNAME_PATTERN)
  nickname?: string | null;

  @IsOptional()
  @IsBoolean()
  leaderboardVisible?: boolean;

  @IsOptional()
  @IsIn(AVATARS)
  avatar?: string | null;
}

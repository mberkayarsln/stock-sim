import { IsString, Matches, MaxLength } from 'class-validator';

export class PushTokenDto {
  @IsString()
  @MaxLength(200)
  @Matches(/^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/)
  token!: string;
}

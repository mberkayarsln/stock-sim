import { IsIn, IsOptional } from 'class-validator';
import { Timeframe, TIMEFRAMES } from '../domain/timeframe';

export class CandlesQueryDto {
  @IsOptional()
  @IsIn(TIMEFRAMES)
  timeframe: Timeframe = '1G';
}

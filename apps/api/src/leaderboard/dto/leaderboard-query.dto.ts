import { IsIn, IsOptional } from 'class-validator';

export const PERIOD_BY_PARAM = { week: 'WEEK', month: 'MONTH', year: 'YEAR' } as const;

export type PeriodParam = keyof typeof PERIOD_BY_PARAM;

export class LeaderboardQueryDto {
  @IsOptional()
  @IsIn(Object.keys(PERIOD_BY_PARAM))
  period?: PeriodParam;
}

import { Transform } from 'class-transformer';
import { IsInt, IsString, Max, Min, MinLength } from 'class-validator';

export class SearchInstrumentsDto {
  @IsString()
  @MinLength(1)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  q!: string;

  @IsInt()
  @Min(1)
  @Max(50)
  @Transform(({ value }) => (value === undefined ? 20 : Number(value)))
  limit: number = 20;
}

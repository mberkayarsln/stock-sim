import { IsUUID } from 'class-validator';

export class AddWatchlistDto {
  @IsUUID()
  instrumentId!: string;
}

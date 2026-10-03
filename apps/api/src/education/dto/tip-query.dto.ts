import { IsIn } from 'class-validator';
import { TIP_SCREENS, TipScreen } from '../tips';

export class TipQueryDto {
  @IsIn(TIP_SCREENS)
  screen!: TipScreen;
}

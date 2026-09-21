import { Instrument } from './instrument';
import { InstrumentType } from './instrument-type.enum';

export class Fund extends Instrument {
  readonly type = InstrumentType.FUND;

  supportsIntradayTrading(): boolean {
    return false;
  }
}

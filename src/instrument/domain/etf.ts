import { Instrument } from './instrument';
import { InstrumentType } from './instrument-type.enum';

export class Etf extends Instrument {
  readonly type = InstrumentType.ETF;

  supportsIntradayTrading(): boolean {
    return true;
  }
}

import { Instrument } from './instrument';
import { InstrumentType } from './instrument-type.enum';

export class Stock extends Instrument {
  readonly type = InstrumentType.STOCK;

  supportsIntradayTrading(): boolean {
    return true;
  }
}

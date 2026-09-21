import { Currency } from '../../common/money/currency.enum';
import { InstrumentType } from './instrument-type.enum';
import { SymbolId } from './symbol-id';

export abstract class Instrument {
  constructor(
    readonly id: string,
    readonly symbolId: SymbolId,
    readonly name: string,
    readonly currency: Currency,
  ) {}

  abstract readonly type: InstrumentType;

  abstract supportsIntradayTrading(): boolean;
}

import { Currency } from '@prisma/client';
import { InstrumentType } from './instrument-type.enum';
import { SymbolId } from './symbol-id';
import { behaviorFor, InstrumentBehavior } from './instrument-behavior';

export interface InstrumentProps {
  id: string;
  symbolId: SymbolId;
  type: InstrumentType;
  currency: Currency;
  name: string;
}

export class Instrument {
  readonly id: string;
  readonly symbolId: SymbolId;
  readonly type: InstrumentType;
  readonly currency: Currency;
  readonly name: string;

  constructor(props: InstrumentProps) {
    this.id = props.id;
    this.symbolId = props.symbolId;
    this.type = props.type;
    this.currency = props.currency;
    this.name = props.name;
  }

  get behavior(): InstrumentBehavior {
    return behaviorFor(this.type);
  }
}

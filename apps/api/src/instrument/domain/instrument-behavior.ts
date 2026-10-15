import { Prisma } from '@prisma/client';
import { InstrumentType } from './instrument-type.enum';
import { D } from '../../common/prisma/decimal';

export interface InstrumentBehavior {
  readonly type: InstrumentType;
  quantityStep(): Prisma.Decimal;
  isTradable(): boolean;
  normalizeQuantity(quantity: Prisma.Decimal): Prisma.Decimal;
}

abstract class BaseBehavior implements InstrumentBehavior {
  abstract readonly type: InstrumentType;

  quantityStep(): Prisma.Decimal {
    return D(1);
  }

  isTradable(): boolean {
    return true;
  }

  normalizeQuantity(quantity: Prisma.Decimal): Prisma.Decimal {
    const step = this.quantityStep();
    return quantity.dividedBy(step).floor().times(step);
  }
}

class StockBehavior extends BaseBehavior {
  readonly type = InstrumentType.STOCK;
}

class EtfBehavior extends BaseBehavior {
  readonly type = InstrumentType.ETF;
}

class FundBehavior extends BaseBehavior {
  readonly type = InstrumentType.FUND;
}

class OptionBehavior extends BaseBehavior {
  readonly type = InstrumentType.OPTION;
}

const BEHAVIORS: Record<InstrumentType, InstrumentBehavior> = {
  [InstrumentType.STOCK]: new StockBehavior(),
  [InstrumentType.ETF]: new EtfBehavior(),
  [InstrumentType.FUND]: new FundBehavior(),
  [InstrumentType.OPTION]: new OptionBehavior(),
};

export function behaviorFor(type: InstrumentType): InstrumentBehavior {
  return BEHAVIORS[type];
}

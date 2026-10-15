import { Injectable } from '@nestjs/common';
import { InstrumentType, Prisma } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { notionalOf } from '../common/money/notional';
import { Contract } from './contract';

@Injectable()
export class TradeCosts {
  constructor(private readonly config: AppConfig) {}

  commission(contract: Contract, notional: Prisma.Decimal, quantity: Prisma.Decimal): Prisma.Decimal {
    if (contract.type === InstrumentType.OPTION) {
      return new Prisma.Decimal(this.config.OPTION_COMMISSION_PER_CONTRACT).times(quantity);
    }
    return notional.times(new Prisma.Decimal(this.config.COMMISSION_RATE));
  }

  buyTotal(contract: Contract, price: Prisma.Decimal, quantity: Prisma.Decimal): Prisma.Decimal {
    const notional = notionalOf(price, quantity, contract.multiplier);
    return notional.plus(this.commission(contract, notional, quantity));
  }
}

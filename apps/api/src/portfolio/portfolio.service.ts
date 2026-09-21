import { Inject, Injectable, Logger } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { OrderSide, OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toDecimal } from '../common/prisma/decimal';
import { SymbolId } from '../instrument/domain/symbol-id';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
} from '../marketdata/provider/market-data-provider.interface';
import {
  CurrencySummary,
  PortfolioSummary,
  PositionView,
} from './portfolio.types';

@Injectable()
export class PortfolioService {
  private readonly logger = new Logger(PortfolioService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
  ) {}

  async getPositions(userId: string): Promise<PositionView[]> {
    const positions = await this.prisma.position.findMany({
      where: { userId },
      include: { instrument: true },
    });

    const views: PositionView[] = [];
    for (const pos of positions) {
      const quantity = toDecimal(pos.quantity);
      if (quantity.lessThanOrEqualTo(0)) {
        continue;
      }
      const avgCost = toDecimal(pos.avgCost);
      const price = await this.currentPrice(
        pos.instrument.exchange,
        pos.instrument.symbol,
      );

      const valued = price !== null;
      const marketValue = valued ? price.times(quantity) : null;
      const unrealized = valued ? price.minus(avgCost).times(quantity) : null;
      const costBasis = avgCost.times(quantity);
      const pct =
        valued && !costBasis.isZero()
          ? unrealized!.div(costBasis).times(100)
          : null;

      views.push({
        instrumentId: pos.instrumentId,
        exchange: pos.instrument.exchange,
        symbol: pos.instrument.symbol,
        name: pos.instrument.name,
        currency: pos.instrument.currency,
        quantity: quantity.toString(),
        avgCost: avgCost.toString(),
        currentPrice: valued ? price.toString() : null,
        marketValue: marketValue ? marketValue.toString() : null,
        unrealizedPnl: unrealized ? unrealized.toString() : null,
        unrealizedPct: pct ? pct.toString() : null,
        valued,
      });
    }
    return views;
  }

  async getSummary(userId: string): Promise<PortfolioSummary> {
    const positions = await this.getPositions(userId);
    const wallets = await this.prisma.wallet.findMany({ where: { userId } });
    const realizedByCurrency = await this.realizedByCurrency(userId);

    const currencies = new Set<string>();
    positions.forEach((p) => currencies.add(p.currency));
    wallets.forEach((w) => currencies.add(w.currency));
    realizedByCurrency.forEach((_v, k) => currencies.add(k));

    const byCurrency: CurrencySummary[] = [];
    for (const currency of currencies) {
      const inCurrency = positions.filter((p) => p.currency === currency);
      let cost = new Decimal(0);
      let marketValue = new Decimal(0);
      let unrealized = new Decimal(0);
      let valuedCount = 0;
      const unvaluedSymbols: string[] = [];

      for (const p of inCurrency) {
        cost = cost.plus(new Decimal(p.avgCost).times(p.quantity));
        if (p.valued) {
          marketValue = marketValue.plus(new Decimal(p.marketValue!));
          unrealized = unrealized.plus(new Decimal(p.unrealizedPnl!));
          valuedCount += 1;
        } else {
          unvaluedSymbols.push(p.symbol);
        }
      }

      const wallet = wallets.find((w) => w.currency === currency);
      const cash = wallet ? toDecimal(wallet.balance) : new Decimal(0);
      const realized = realizedByCurrency.get(currency) ?? new Decimal(0);
      const equity = cash.plus(marketValue);

      byCurrency.push({
        currency,
        cost: cost.toString(),
        marketValue: marketValue.toString(),
        unrealizedPnl: unrealized.toString(),
        realizedPnl: realized.toString(),
        cash: cash.toString(),
        equity: equity.toString(),
        valuedCount,
        unvaluedCount: unvaluedSymbols.length,
        unvaluedSymbols,
        complete: unvaluedSymbols.length === 0,
      });
    }

    return { byCurrency };
  }

  private async realizedByCurrency(
    userId: string,
  ): Promise<Map<string, Decimal>> {
    const sells = await this.prisma.order.findMany({
      where: {
        userId,
        status: OrderStatus.FILLED,
        side: OrderSide.SELL,
        NOT: { realizedPnl: null },
      },
      include: { instrument: true },
    });
    const map = new Map<string, Decimal>();
    for (const order of sells) {
      const currency = order.instrument.currency;
      const prev = map.get(currency) ?? new Decimal(0);
      map.set(currency, prev.plus(toDecimal(order.realizedPnl!)));
    }
    return map;
  }

  private async currentPrice(
    exchange: string,
    symbol: string,
  ): Promise<Decimal | null> {
    try {
      const quote = await this.provider.getQuote(SymbolId.of(exchange, symbol));
      return quote.price;
    } catch (error) {
      this.logger.warn(
        `No quote for ${exchange}:${symbol}: ${String(error)}`,
      );
      return null;
    }
  }
}

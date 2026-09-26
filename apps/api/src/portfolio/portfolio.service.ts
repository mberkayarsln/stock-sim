import { Injectable } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { OrderSide, OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { toDecimal } from '../common/prisma/decimal';
import { SymbolId } from '../instrument/domain/symbol-id';
import { MarketQuoteService } from '../marketdata/quote/market-quote.service';
import {
  CurrencySummary,
  PortfolioSummary,
  PositionView,
} from './portfolio.types';

interface LoadedPositions {
  views: PositionView[];
  todayByCurrency: Map<string, Decimal>;
}

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly marketQuote: MarketQuoteService,
  ) {}

  async getPositions(userId: string): Promise<PositionView[]> {
    return (await this.load(userId)).views;
  }

  async getSummary(userId: string): Promise<PortfolioSummary> {
    const { views, todayByCurrency } = await this.load(userId);
    const wallets = await this.prisma.wallet.findMany({ where: { userId } });
    const realizedByCurrency = await this.realizedByCurrency(userId);

    const currencies = new Set<string>();
    views.forEach((p) => currencies.add(p.currency));
    wallets.forEach((w) => currencies.add(w.currency));
    realizedByCurrency.forEach((_v, k) => currencies.add(k));

    const byCurrency: CurrencySummary[] = [];
    for (const currency of currencies) {
      const inCurrency = views.filter((p) => p.currency === currency);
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
      const today = todayByCurrency.get(currency) ?? new Decimal(0);

      byCurrency.push({
        currency,
        cost: cost.toString(),
        marketValue: marketValue.toString(),
        unrealizedPnl: unrealized.toString(),
        realizedPnl: realized.toString(),
        todayPnl: today.toString(),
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

  private async load(userId: string): Promise<LoadedPositions> {
    const positions = (
      await this.prisma.position.findMany({
        where: { userId },
        include: { instrument: true },
      })
    ).filter((p) => toDecimal(p.quantity).greaterThan(0));

    const quotes = await this.marketQuote.getQuoteChanges(
      positions.map((p) =>
        SymbolId.of(p.instrument.exchange, p.instrument.symbol),
      ),
    );

    const views: PositionView[] = [];
    const todayByCurrency = new Map<string, Decimal>();

    for (const pos of positions) {
      const quantity = toDecimal(pos.quantity);
      const avgCost = toDecimal(pos.avgCost);
      const qc = quotes.get(
        SymbolId.of(pos.instrument.exchange, pos.instrument.symbol).key,
      );
      const price = qc?.price ?? null;
      const valued = price !== null;
      const marketValue = valued ? price.times(quantity) : null;
      const unrealized = valued ? price.minus(avgCost).times(quantity) : null;
      const costBasis = avgCost.times(quantity);
      const pct =
        valued && !costBasis.isZero()
          ? unrealized!.div(costBasis).times(100)
          : null;

      if (qc?.change) {
        const currency = pos.instrument.currency;
        const contribution = qc.change.times(quantity);
        todayByCurrency.set(
          currency,
          (todayByCurrency.get(currency) ?? new Decimal(0)).plus(contribution),
        );
      }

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
    return { views, todayByCurrency };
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
}

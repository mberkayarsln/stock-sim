import { Injectable } from '@nestjs/common';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { D } from '../common/prisma/decimal';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { AccountCashService } from './account/account-cash.service';
import { CurrencyBucket, PortfolioSummary, PositionView } from './portfolio.types';

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: AccountCashService,
    private readonly quotes: MarketQuoteService,
  ) {}

  async listPositionViews(userId: string): Promise<PositionView[]> {
    const rows = await this.prisma.position.findMany({
      where: { userId, quantity: { gt: 0 } },
      include: { instrument: true },
    });

    const views: PositionView[] = [];
    for (const row of rows) {
      const quote = await this.quotes.getQuote(row.instrument.symbol);
      const price = quote?.price ?? null;
      const marketValue = price ? price.times(row.quantity) : null;
      const unrealized = price ? price.minus(row.avgCost).times(row.quantity) : null;
      views.push({
        instrumentId: row.instrumentId,
        symbol: row.instrument.symbol,
        exchange: row.instrument.exchange,
        currency: row.instrument.currency,
        quantity: row.quantity.toString(),
        avgCost: row.avgCost.toString(),
        price: price ? price.toString() : null,
        marketValue: marketValue ? marketValue.toString() : null,
        unrealizedPnl: unrealized ? unrealized.toString() : null,
      });
    }
    return views;
  }

  async getSummary(userId: string): Promise<PortfolioSummary> {
    const [wallets, positions] = await Promise.all([
      this.wallets.listWallets(userId),
      this.prisma.position.findMany({ where: { userId, quantity: { gt: 0 } }, include: { instrument: true } }),
    ]);

    const values = new Map<Currency, { positionsValue: Prisma.Decimal; unrealized: Prisma.Decimal }>();
    const bucket = (currency: Currency) => {
      let entry = values.get(currency);
      if (!entry) {
        entry = { positionsValue: D(0), unrealized: D(0) };
        values.set(currency, entry);
      }
      return entry;
    };

    for (const position of positions) {
      const quote = await this.quotes.getQuote(position.instrument.symbol);
      if (!quote) {
        continue;
      }
      const entry = bucket(position.instrument.currency);
      entry.positionsValue = entry.positionsValue.plus(quote.price.times(position.quantity));
      entry.unrealized = entry.unrealized.plus(quote.price.minus(position.avgCost).times(position.quantity));
    }

    const currencies = new Set<Currency>([...wallets.map((w) => w.currency), ...values.keys()]);
    const byCurrency: CurrencyBucket[] = [];
    for (const currency of currencies) {
      const wallet = wallets.find((w) => w.currency === currency);
      const cash = wallet?.balance ?? D(0);
      const reserved = wallet?.reserved ?? D(0);
      const entry = values.get(currency) ?? { positionsValue: D(0), unrealized: D(0) };
      byCurrency.push({
        currency,
        cash: cash.toString(),
        reserved: reserved.toString(),
        positionsValue: entry.positionsValue.toString(),
        equity: cash.plus(entry.positionsValue).toString(),
        unrealizedPnl: entry.unrealized.toString(),
      });
    }

    return { byCurrency };
  }
}

import { Injectable } from '@nestjs/common';
import { Currency, InstrumentType, Prisma } from '@prisma/client';
import { OptionMarketService } from '../marketdata/options/option-market.service';
import { optionTermsOf } from '../instrument/instrument.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { D } from '../common/prisma/decimal';
import { notionalOf } from '../common/money/notional';
import { MarketQuoteService } from '../marketdata/market-quote.service';
import { AccountCashService } from './account/account-cash.service';
import { CurrencyBucket, PortfolioSummary, PositionView } from './portfolio.types';

const QUOTE_BATCH = 100;

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: AccountCashService,
    private readonly quotes: MarketQuoteService,
    private readonly options: OptionMarketService,
  ) {}

  private async pricesFor(instruments: { symbol: string; type: InstrumentType }[]): Promise<Map<string, Prisma.Decimal>> {
    const prices = new Map<string, Prisma.Decimal>();
    const stocks = [...new Set(instruments.filter((i) => i.type !== InstrumentType.OPTION).map((i) => i.symbol.toUpperCase()))];
    const options = [...new Set(instruments.filter((i) => i.type === InstrumentType.OPTION).map((i) => i.symbol.toUpperCase()))];
    for (let i = 0; i < stocks.length; i += QUOTE_BATCH) {
      for (const quote of await this.quotes.getQuotes(stocks.slice(i, i + QUOTE_BATCH))) {
        prices.set(quote.symbol.toUpperCase(), quote.price);
      }
    }
    if (options.length > 0) {
      for (const quote of await this.options.quotes(options)) {
        if (quote.mark) prices.set(quote.symbol.toUpperCase(), quote.mark);
      }
    }
    return prices;
  }

  async listPositionViews(userId: string): Promise<PositionView[]> {
    const rows = await this.prisma.position.findMany({
      where: { userId, quantity: { gt: 0 } },
      include: { instrument: true },
    });

    const priceBySymbol = await this.pricesFor(rows.map((r) => r.instrument));

    const views: PositionView[] = [];
    for (const row of rows) {
      const price = priceBySymbol.get(row.instrument.symbol.toUpperCase()) ?? null;
      const multiplier = row.instrument.multiplier;
      const marketValue = price ? notionalOf(price, row.quantity, multiplier) : null;
      const unrealized = price ? notionalOf(price.minus(row.avgCost), row.quantity, multiplier) : null;
      views.push({
        instrumentId: row.instrumentId,
        symbol: row.instrument.symbol,
        exchange: row.instrument.exchange,
        currency: row.instrument.currency,
        instrumentType: row.instrument.type,
        multiplier,
        option: optionTermsOf(row.instrument),
        quantity: row.quantity.toString(),
        available: row.quantity.minus(row.reserved).toString(),
        avgCost: row.avgCost.toString(),
        price: price ? price.toString() : null,
        marketValue: marketValue ? marketValue.toString() : null,
        unrealizedPnl: unrealized ? unrealized.toString() : null,
      });
    }
    return views;
  }

  async equityByUser(currency: Currency): Promise<Map<string, Prisma.Decimal>> {
    const [wallets, positions] = await Promise.all([
      this.prisma.wallet.findMany({ where: { currency }, select: { userId: true, balance: true } }),
      this.prisma.position.findMany({
        where: { quantity: { gt: 0 }, instrument: { currency } },
        select: { userId: true, quantity: true, avgCost: true, instrument: { select: { symbol: true, type: true, multiplier: true } } },
      }),
    ]);

    const priceBySymbol = await this.pricesFor(positions.map((p) => p.instrument));

    const equity = new Map<string, Prisma.Decimal>(wallets.map((w) => [w.userId, w.balance]));
    for (const position of positions) {
      const price = priceBySymbol.get(position.instrument.symbol.toUpperCase()) ?? position.avgCost;
      equity.set(position.userId, (equity.get(position.userId) ?? D(0)).plus(notionalOf(price, position.quantity, position.instrument.multiplier)));
    }
    return equity;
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

    const priceBySymbol = await this.pricesFor(positions.map((p) => p.instrument));

    for (const position of positions) {
      const price = priceBySymbol.get(position.instrument.symbol.toUpperCase());
      if (!price) {
        continue;
      }
      const entry = bucket(position.instrument.currency);
      const multiplier = position.instrument.multiplier;
      entry.positionsValue = entry.positionsValue.plus(notionalOf(price, position.quantity, multiplier));
      entry.unrealized = entry.unrealized.plus(notionalOf(price.minus(position.avgCost), position.quantity, multiplier));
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

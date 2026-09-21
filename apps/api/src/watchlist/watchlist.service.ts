import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Instrument as InstrumentRow } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import { toInstrumentView } from '../instrument/instrument-view';
import { SymbolId } from '../instrument/domain/symbol-id';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
  Quote,
} from '../marketdata/provider/market-data-provider.interface';
import { WatchlistItemView } from './watchlist.types';

@Injectable()
export class WatchlistService {
  private readonly logger = new Logger(WatchlistService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
  ) {}

  async list(userId: string): Promise<WatchlistItemView[]> {
    const items = await this.prisma.watchlistItem.findMany({
      where: { userId },
      include: { instrument: true },
      orderBy: { createdAt: 'asc' },
    });
    const rows = items.map((i) => i.instrument);
    const quotes = await this.quotesFor(rows);
    return rows.map((row) => this.toView(row, quotes));
  }

  async add(userId: string, instrumentId: string): Promise<WatchlistItemView> {
    const instrument = await this.instruments.findById(instrumentId);
    if (!instrument) {
      throw new NotFoundException('Instrument not found');
    }
    await this.prisma.watchlistItem.upsert({
      where: { userId_instrumentId: { userId, instrumentId } },
      create: { userId, instrumentId },
      update: {},
    });
    const row = await this.prisma.instrument.findUniqueOrThrow({
      where: { id: instrumentId },
    });
    const quotes = await this.quotesFor([row]);
    return this.toView(row, quotes);
  }

  async remove(userId: string, instrumentId: string): Promise<void> {
    await this.prisma.watchlistItem.deleteMany({
      where: { userId, instrumentId },
    });
  }

  private async quotesFor(
    rows: InstrumentRow[],
  ): Promise<Map<string, Quote>> {
    if (rows.length === 0) {
      return new Map();
    }
    const symbolIds = rows.map((r) => SymbolId.of(r.exchange, r.symbol));
    try {
      return await this.provider.getQuotes(symbolIds);
    } catch (error) {
      this.logger.warn(`Watchlist quotes failed: ${String(error)}`);
      return new Map();
    }
  }

  private toView(
    row: InstrumentRow,
    quotes: Map<string, Quote>,
  ): WatchlistItemView {
    const key = SymbolId.of(row.exchange, row.symbol).key;
    const quote = quotes.get(key);
    return {
      ...toInstrumentView(row),
      lastPrice: quote ? quote.price.toString() : null,
      lastPriceAt: quote ? quote.at.toISOString() : null,
    };
  }
}

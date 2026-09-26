import { Injectable, NotFoundException } from '@nestjs/common';
import { Instrument as InstrumentRow } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentService } from '../instrument/instrument.service';
import {
  QuotedInstrumentView,
  toQuotedInstrumentView,
} from '../instrument/instrument-view';
import { SymbolId } from '../instrument/domain/symbol-id';
import {
  MarketQuoteService,
  QuoteChange,
} from '../marketdata/quote/market-quote.service';

@Injectable()
export class WatchlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly instruments: InstrumentService,
    private readonly marketQuote: MarketQuoteService,
  ) {}

  async list(userId: string): Promise<QuotedInstrumentView[]> {
    const items = await this.prisma.watchlistItem.findMany({
      where: { userId },
      include: { instrument: true },
      orderBy: { createdAt: 'asc' },
    });
    const rows = items.map((i) => i.instrument);
    const quotes = await this.marketQuote.getQuoteChanges(
      rows.map((r) => SymbolId.of(r.exchange, r.symbol)),
    );
    return rows.map((row) => this.toView(row, quotes));
  }

  async add(
    userId: string,
    instrumentId: string,
  ): Promise<QuotedInstrumentView> {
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
    const qc = await this.marketQuote.getQuoteChange(
      SymbolId.of(row.exchange, row.symbol),
    );
    return toQuotedInstrumentView(row, qc);
  }

  async remove(userId: string, instrumentId: string): Promise<void> {
    await this.prisma.watchlistItem.deleteMany({
      where: { userId, instrumentId },
    });
  }

  private toView(
    row: InstrumentRow,
    quotes: Map<string, QuoteChange>,
  ): QuotedInstrumentView {
    const qc = quotes.get(SymbolId.of(row.exchange, row.symbol).key) ?? null;
    return toQuotedInstrumentView(row, qc);
  }
}

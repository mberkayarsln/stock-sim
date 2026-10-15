import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InstrumentView } from './instrument.view';
import { toView } from './instrument.mapper';

@Injectable()
export class InstrumentService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<InstrumentView> {
    const row = await this.prisma.instrument.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException(`Instrument ${id} not found`);
    }
    return toView(row);
  }

  async findBySymbol(exchange: string, symbol: string): Promise<InstrumentView> {
    const row = await this.prisma.instrument.findUnique({
      where: {
        exchange_symbol: {
          exchange: exchange.trim().toUpperCase(),
          symbol: symbol.trim().toUpperCase(),
        },
      },
    });
    if (!row) {
      throw new NotFoundException(`Instrument ${exchange}:${symbol} not found`);
    }
    return toView(row);
  }

  async findBySymbols(symbols: string[]): Promise<InstrumentView[]> {
    const upper = [...new Set(symbols.map((s) => s.trim().toUpperCase()))].filter(Boolean);
    if (upper.length === 0) {
      return [];
    }
    const rows = await this.prisma.instrument.findMany({
      where: { symbol: { in: upper }, type: { not: 'OPTION' } },
      distinct: ['symbol'],
      orderBy: [{ symbol: 'asc' }, { exchange: 'asc' }],
    });
    return rows.map(toView);
  }

  async search(query: string, limit: number): Promise<InstrumentView[]> {
    const q = query.trim();
    const rows = await this.prisma.instrument.findMany({
      where: {
        type: { not: 'OPTION' },
        OR: [
          { symbol: { contains: q, mode: 'insensitive' } },
          { name: { contains: q, mode: 'insensitive' } },
        ],
      },
      distinct: ['symbol'],
      orderBy: [{ symbol: 'asc' }, { exchange: 'asc' }],
      take: 100,
    });

    const upper = q.toUpperCase();
    const score = (symbol: string): number => {
      if (symbol === upper) return 0;
      if (symbol.startsWith(upper)) return 1;
      if (symbol.includes(upper)) return 2;
      return 3;
    };

    return rows
      .map(toView)
      .sort((a, b) => {
        const diff = score(a.symbol) - score(b.symbol);
        if (diff !== 0) return diff;
        if (a.symbol.length !== b.symbol.length) return a.symbol.length - b.symbol.length;
        return a.symbol.localeCompare(b.symbol);
      })
      .slice(0, limit);
  }
}

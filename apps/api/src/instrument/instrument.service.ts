import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Currency as PrismaCurrency, InstrumentType as PrismaInstrumentType } from '@prisma/client';
import { Instrument } from './domain/instrument';
import { SymbolId } from './domain/symbol-id';
import { InstrumentSpec, toDomain, toPersistence } from './instrument.mapper';
import { InstrumentView, toInstrumentView } from './instrument-view';

@Injectable()
export class InstrumentService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Instrument | null> {
    const row = await this.prisma.instrument.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async search(query: string, limit: number): Promise<InstrumentView[]> {
    const rows = await this.prisma.instrument.findMany({
      where: {
        OR: [
          { symbol: { contains: query, mode: 'insensitive' } },
          { name: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { symbol: 'asc' },
    });
    return rows.map(toInstrumentView);
  }

  async findBySymbol(symbolId: SymbolId): Promise<Instrument | null> {
    const row = await this.prisma.instrument.findUnique({
      where: {
        exchange_symbol: {
          exchange: symbolId.exchange,
          symbol: symbolId.symbol,
        },
      },
    });
    return row ? toDomain(row) : null;
  }

  async list(): Promise<Instrument[]> {
    const rows = await this.prisma.instrument.findMany();
    return rows.map(toDomain);
  }

  async upsert(spec: InstrumentSpec): Promise<Instrument> {
    const data = toPersistence(spec);
    const row = await this.prisma.instrument.upsert({
      where: {
        exchange_symbol: {
          exchange: data.exchange,
          symbol: data.symbol,
        },
      },
      create: {
        ...data,
        type: data.type as unknown as PrismaInstrumentType,
        currency: data.currency as unknown as PrismaCurrency,
      },
      update: {
        type: data.type as unknown as PrismaInstrumentType,
        currency: data.currency as unknown as PrismaCurrency,
        name: data.name,
      },
    });
    return toDomain(row);
  }
}

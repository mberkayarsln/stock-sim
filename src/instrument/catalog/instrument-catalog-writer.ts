import { Injectable } from '@nestjs/common';
import { Currency, InstrumentType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { InstrumentSpec } from '../instrument.mapper';

const CHUNK_SIZE = 1000;

@Injectable()
export class InstrumentCatalogWriter {
  constructor(private readonly prisma: PrismaService) {}

  async write(specs: InstrumentSpec[]): Promise<number> {
    let written = 0;
    for (let i = 0; i < specs.length; i += CHUNK_SIZE) {
      const chunk = specs.slice(i, i + CHUNK_SIZE);
      const result = await this.prisma.instrument.createMany({
        data: chunk.map((spec) => this.toRow(spec)),
        skipDuplicates: true,
      });
      written += result.count;
    }
    return written;
  }

  private toRow(spec: InstrumentSpec): Prisma.InstrumentCreateManyInput {
    return {
      exchange: spec.symbolId.exchange,
      symbol: spec.symbolId.symbol,
      type: spec.type as unknown as InstrumentType,
      currency: spec.currency as unknown as Currency,
      name: spec.name,
    };
  }
}

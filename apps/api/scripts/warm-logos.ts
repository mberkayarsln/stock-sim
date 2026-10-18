import { PrismaClient } from '@prisma/client';
import { LogoService } from '../src/marketdata/logo/logo.service';
import { PrismaService } from '../src/prisma/prisma.service';

const POPULAR = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AMD'];
const CONCURRENCY = 4;

async function symbolsInUse(prisma: PrismaClient): Promise<string[]> {
  const used = { OR: [{ positions: { some: {} } }, { orders: { some: {} } }, { watchlistItems: { some: {} } }, { priceAlerts: { some: {} } }] };
  const [stocks, options] = await Promise.all([
    prisma.instrument.findMany({ where: { type: { not: 'OPTION' }, ...used }, select: { symbol: true } }),
    prisma.instrument.findMany({ where: { type: 'OPTION', underlyingSymbol: { not: null } }, select: { underlyingSymbol: true } }),
  ]);
  return [...stocks.map((s) => s.symbol), ...options.map((o) => o.underlyingSymbol!)];
}

async function main(): Promise<void> {
  const extra = process.argv.slice(2).map((s) => s.toUpperCase());
  const prisma = new PrismaClient();
  try {
    const symbols = [...new Set([...POPULAR, ...extra, ...(await symbolsInUse(prisma))])].sort();
    const before = new Set((await prisma.stockLogo.findMany({ select: { symbol: true } })).map((r) => r.symbol));
    const logos = new LogoService(prisma as unknown as PrismaService);
    const missing: string[] = [];
    let added = 0;
    for (let i = 0; i < symbols.length; i += CONCURRENCY) {
      await Promise.all(
        symbols.slice(i, i + CONCURRENCY).map(async (symbol) => {
          const logo = await logos.getLogo(symbol);
          if (!logo) missing.push(symbol);
          else if (!before.has(symbol)) added += 1;
        }),
      );
    }
    const total = await prisma.stockLogo.count();
    console.log(JSON.stringify({ checked: symbols.length, added, alreadyStored: symbols.length - added - missing.length, missing: missing.sort(), totalStored: total }));
  } finally {
    await prisma.$disconnect();
  }
}

void main();

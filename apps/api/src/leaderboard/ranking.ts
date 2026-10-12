import { Prisma } from '@prisma/client';
import { ZERO } from '../common/prisma/decimal';

export interface Candidate {
  userId: string;
  visible: boolean;
  start: Prisma.Decimal;
  equity: Prisma.Decimal;
}

export interface RankedEntry {
  userId: string;
  start: Prisma.Decimal;
  equity: Prisma.Decimal;
  profit: Prisma.Decimal;
  returnPct: Prisma.Decimal;
  rank: number;
}

type Scored = Candidate & { profit: Prisma.Decimal; returnPct: Prisma.Decimal };

function better(a: Scored, b: Scored): number {
  return b.returnPct.comparedTo(a.returnPct) || b.profit.comparedTo(a.profit) || a.userId.localeCompare(b.userId);
}

export function rankCandidates(candidates: Candidate[]): RankedEntry[] {
  const scored: Scored[] = candidates.map((c) => {
    const profit = c.equity.minus(c.start);
    const returnPct = c.start.greaterThan(0) ? profit.dividedBy(c.start).times(100) : ZERO;
    return { ...c, profit, returnPct };
  });

  const visible = scored.filter((c) => c.visible).sort(better);
  const ranked: RankedEntry[] = visible.map((c, i) => ({ userId: c.userId, start: c.start, equity: c.equity, profit: c.profit, returnPct: c.returnPct, rank: i + 1 }));

  for (const hidden of scored.filter((c) => !c.visible)) {
    const ahead = visible.filter((v) => better(v, hidden) < 0).length;
    ranked.push({ userId: hidden.userId, start: hidden.start, equity: hidden.equity, profit: hidden.profit, returnPct: hidden.returnPct, rank: ahead + 1 });
  }
  return ranked;
}

import { D } from '../common/prisma/decimal';
import { rankCandidates } from './ranking';

const c = (userId: string, start: number, equity: number, visible = true) => ({ userId, visible, start: D(start), equity: D(equity) });

describe('rankCandidates', () => {
  it('ranks visible users by return percentage', () => {
    const ranked = rankCandidates([c('a', 100000, 104000), c('b', 100000, 110000), c('c', 50000, 52500)]);
    const byUser = Object.fromEntries(ranked.map((r) => [r.userId, r]));
    expect(byUser.b.rank).toBe(1);
    expect(byUser.c.rank).toBe(2);
    expect(byUser.a.rank).toBe(3);
    expect(byUser.c.returnPct.toString()).toBe('5');
    expect(byUser.a.profit.toString()).toBe('4000');
  });

  it('breaks ties by profit', () => {
    const ranked = rankCandidates([c('small', 50000, 55000), c('big', 100000, 110000)]);
    expect(ranked.find((r) => r.userId === 'big')!.rank).toBe(1);
  });

  it('keeps the list gap-free and gives hidden users their would-be rank', () => {
    const ranked = rankCandidates([c('a', 100000, 110000), c('hidden', 100000, 105000, false), c('b', 100000, 101000)]);
    const visibleRanks = ranked.filter((r) => r.userId !== 'hidden').map((r) => r.rank).sort();
    expect(visibleRanks).toEqual([1, 2]);
    expect(ranked.find((r) => r.userId === 'hidden')!.rank).toBe(2);
  });

  it('handles losses', () => {
    const ranked = rankCandidates([c('down', 100000, 93600), c('flat', 100000, 100000)]);
    expect(ranked.find((r) => r.userId === 'down')!.returnPct.toString()).toBe('-6.4');
    expect(ranked.find((r) => r.userId === 'flat')!.rank).toBe(1);
  });
});

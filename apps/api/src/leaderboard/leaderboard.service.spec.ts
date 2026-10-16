import { Prisma } from '@prisma/client';
import { FILL_RECOMPUTE_DELAY_MS, LeaderboardService } from './leaderboard.service';
import { LEADERBOARD_UPDATED } from './leaderboard.events';

describe('LeaderboardService.onOrderFilled', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('coalesces fills into a single recompute after a short delay', () => {
    const service = Object.create(LeaderboardService.prototype) as LeaderboardService;
    const recompute = jest.spyOn(service, 'recompute').mockResolvedValue(undefined);

    service.onOrderFilled();
    service.onOrderFilled();
    service.onOrderFilled();
    expect(recompute).not.toHaveBeenCalled();

    jest.advanceTimersByTime(FILL_RECOMPUTE_DELAY_MS);
    expect(recompute).toHaveBeenCalledTimes(1);

    service.onOrderFilled();
    jest.advanceTimersByTime(FILL_RECOMPUTE_DELAY_MS);
    expect(recompute).toHaveBeenCalledTimes(2);
  });
});

describe('LeaderboardService.recompute', () => {
  function setup() {
    const service = Object.create(LeaderboardService.prototype) as LeaderboardService;
    const emit = jest.fn();
    let release: () => void = () => undefined;
    const computeAll = jest.fn().mockImplementation(() => new Promise<void>((resolve) => (release = resolve)));
    Object.assign(service, { running: null, rerun: false, emitter: { emit }, computeAll });
    return { service, emit, computeAll, release: () => release() };
  }

  it('runs once more when a fill arrives during a running compute and announces each result', async () => {
    const { service, emit, computeAll, release } = setup();
    const first = service.recompute();
    const second = service.recompute();
    await Promise.resolve();
    expect(computeAll).toHaveBeenCalledTimes(1);

    release();
    await new Promise(process.nextTick);
    expect(computeAll).toHaveBeenCalledTimes(2);

    release();
    await Promise.all([first, second]);
    expect(computeAll).toHaveBeenCalledTimes(2);
    expect(emit).toHaveBeenCalledTimes(2);
    expect(emit).toHaveBeenCalledWith(LEADERBOARD_UPDATED);
  });

  it('runs a single compute when nothing arrives meanwhile', async () => {
    const { service, emit, computeAll, release } = setup();
    const done = service.recompute();
    await Promise.resolve();
    release();
    await done;
    expect(computeAll).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledTimes(1);
  });
});

describe('LeaderboardService.equityBaselines', () => {
  const snapshots = [
    { day: '2026-09-30', equity: '100500' },
    { day: '2026-10-09', equity: '101000' },
    { day: '2026-10-14', equity: '99000' },
    { day: '2026-10-15', equity: '99500' },
  ];

  function setup(rows = snapshots) {
    const service = Object.create(LeaderboardService.prototype) as LeaderboardService;
    const findFirst = jest.fn().mockImplementation(({ where }: { where: { day: { lt: Date } } }) => {
      const match = rows.filter((r) => new Date(`${r.day}T00:00:00Z`) < where.day.lt).at(-1);
      return Promise.resolve(match ? { equity: new Prisma.Decimal(match.equity) } : null);
    });
    Object.assign(service, { prisma: { equitySnapshot: { findFirst } }, config: { STARTING_CASH: 100000 } });
    return service;
  }

  it('takes the last close before today, this week and this month', async () => {
    const result = await setup().equityBaselines('u1', new Date('2026-10-16T18:00:00Z'));
    expect(result).toEqual({ start: '100000', day: '99500', week: '101000', month: '100500' });
  });

  it('uses the latest close on weekends so the day shows no change', async () => {
    const result = await setup().equityBaselines('u1', new Date('2026-10-17T15:00:00Z'));
    expect(result.day).toBe('99500');
  });

  it('falls back to the starting cash when the user has no earlier close', async () => {
    const result = await setup([]).equityBaselines('u1', new Date('2026-10-16T18:00:00Z'));
    expect(result).toEqual({ start: '100000', day: '100000', week: '100000', month: '100000' });
  });
});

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

import { FILL_RECOMPUTE_DELAY_MS, LeaderboardService } from './leaderboard.service';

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

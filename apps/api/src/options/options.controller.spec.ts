import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OptionType, Prisma } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { InstrumentService } from '../instrument/instrument.service';
import { OptionMarketService } from '../marketdata/options/option-market.service';
import { OptionsController } from './options.controller';

const D = (v: string) => new Prisma.Decimal(v);
const config = Object.assign(new AppConfig(), { ALPACA_OPTIONS_FEED: 'indicative' });

describe('OptionsController', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date('2026-10-15T16:00:00Z')));
  afterEach(() => jest.useRealTimers());

  it('returns a chain with decimals as strings and the feed it came from', async () => {
    const market = {
      chain: jest.fn().mockResolvedValue({
        underlying: 'AAPL',
        expiration: '2026-11-20',
        type: OptionType.CALL,
        underlyingPrice: D('341'),
        rows: [{ symbol: 'AAPL261120C00340000', strike: D('340'), bid: D('12.02'), ask: D('12.24'), mark: D('12.13'), last: null, previousClose: null, delta: 0.59, impliedVolatility: 0.27, quoteAt: new Date('2026-10-15T15:59:00Z') }],
      }),
    } as unknown as OptionMarketService;
    const controller = new OptionsController(market, {} as InstrumentService, config);

    const view = await controller.chain('aapl', { expiration: '2026-11-20', type: 'call' });
    expect(market.chain).toHaveBeenCalledWith('AAPL', '2026-11-20', OptionType.CALL);
    expect(view).toMatchObject({ underlying: 'AAPL', underlyingPrice: '341', feed: 'indicative' });
    expect(view.rows[0]).toMatchObject({ strike: '340', bid: '12.02', ask: '12.24', mark: '12.13', quoteAt: '2026-10-15T15:59:00.000Z' });
  });

  it('rejects malformed underlyings', () => {
    const controller = new OptionsController({} as OptionMarketService, {} as InstrumentService, config);
    expect(() => controller.expirations('aapl; drop')).toThrow(BadRequestException);
  });

  it('registers a live contract and refuses malformed, expired or unknown ones', async () => {
    const contract = { symbol: 'AAPL261120C00340000', underlying: 'AAPL', expiration: '2026-11-20', type: OptionType.CALL, strike: D('340'), multiplier: 100 };
    const market = { contract: jest.fn().mockImplementation((s: string) => (s === contract.symbol ? contract : null)) } as unknown as OptionMarketService;
    const instruments = { ensureOption: jest.fn().mockResolvedValue({ id: 'i1' }) } as unknown as InstrumentService;
    const controller = new OptionsController(market, instruments, config);

    await expect(controller.resolve('AAPL261120C00340000')).resolves.toEqual({ id: 'i1' });
    expect(instruments.ensureOption).toHaveBeenCalledWith(contract);
    await expect(controller.resolve('AAPL')).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.resolve('AAPL261009C00340000')).rejects.toBeInstanceOf(BadRequestException);
    await expect(controller.resolve('AAPL261120C00999000')).rejects.toBeInstanceOf(NotFoundException);
  });
});

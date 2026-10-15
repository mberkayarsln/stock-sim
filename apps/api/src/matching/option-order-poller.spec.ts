import { Currency, Order, OrderSide, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MarketSubscriptions } from '../marketdata/market-subscriptions.service';
import { OptionQuote } from '../marketdata/options/option-types';
import { MarketCalendar } from './calendar/market-calendar';
import { MatchingOrchestrator } from './matching.orchestrator';
import { OptionOrderPoller } from './option-order-poller';
import { OptionPricer, optionFillPrice } from './option-pricer';
import { PendingOrderBook } from './pending-order-book';
import { Contract } from './contract';

const D = (v: string) => new Prisma.Decimal(v);
const OCC = 'AAPL261120C00340000';
const OPTION: Contract = { type: 'OPTION', currency: Currency.USD, multiplier: 100 };
const MAX_AGE = 30 * 60_000;
const now = new Date('2026-10-15T16:00:00Z');

const quote = (bid: string, ask: string, at: Date): OptionQuote => ({ symbol: OCC, bid: D(bid), ask: D(ask), mark: null, at });

const order = (overrides: Partial<Order>): Order =>
  ({
    id: 'o1',
    userId: 'u1',
    instrumentId: 'i1',
    side: 'BUY',
    type: 'MARKET',
    timeInForce: 'DAY',
    quantity: D('2'),
    limitPrice: null,
    status: 'PENDING',
    createdAt: new Date('2026-10-15T15:50:00Z'),
    ...overrides,
  }) as Order;

describe('optionFillPrice', () => {
  it('buys at the ask and sells at the bid', () => {
    expect(optionFillPrice(OrderSide.BUY, quote('12.02', '12.24', now), now, MAX_AGE)?.toString()).toBe('12.24');
    expect(optionFillPrice(OrderSide.SELL, quote('12.02', '12.24', now), now, MAX_AGE)?.toString()).toBe('12.02');
  });

  it('refuses stale quotes and a missing ask', () => {
    expect(optionFillPrice(OrderSide.BUY, quote('1', '2', new Date(now.getTime() - MAX_AGE - 1)), now, MAX_AGE)).toBeNull();
    expect(optionFillPrice(OrderSide.BUY, quote('0', '0', now), now, MAX_AGE)).toBeNull();
    expect(optionFillPrice(OrderSide.SELL, quote('0', '0.05', now), now, MAX_AGE)?.toString()).toBe('0');
  });
});

describe('OptionOrderPoller', () => {
  function setup(q: OptionQuote, pending: Order, open = true) {
    const subscriptions = { hold: jest.fn(), release: jest.fn() };
    const book = new PendingOrderBook({} as PrismaService, subscriptions as unknown as MarketSubscriptions);
    book.add(pending, OCC, OPTION);
    const pricer = new OptionPricer({ quotes: jest.fn().mockResolvedValue([q]) } as never, { OPTION_QUOTE_MAX_AGE_MS: MAX_AGE } as never);
    const orchestrator = { tryFill: jest.fn() } as unknown as MatchingOrchestrator;
    const poller = new OptionOrderPoller({ isOpen: () => open } as unknown as MarketCalendar, book, pricer, orchestrator);
    return { poller, orchestrator, subscriptions, book };
  }

  it('holds the contract for streaming while an order waits on it', () => {
    const { subscriptions, book } = setup(quote('1', '2', now), order({}));
    expect(subscriptions.hold).toHaveBeenCalledWith(OCC);
    book.remove('o1');
    expect(subscriptions.release).toHaveBeenCalledWith(OCC);
  });

  it('fills as soon as a streamed quote arrives after the order', async () => {
    const { poller, orchestrator } = setup(quote('0', '0', now), order({}));
    await poller.onQuote(quote('12.02', '12.24', now), now);
    expect(orchestrator.tryFill).toHaveBeenCalledWith(expect.objectContaining({ id: 'o1' }), OPTION, D('12.24'));
  });

  it('ignores streamed quotes from before the order and while the market is closed', async () => {
    const early = setup(quote('0', '0', now), order({}));
    await early.poller.onQuote(quote('12.02', '12.24', new Date('2026-10-15T15:40:00Z')), now);
    expect(early.orchestrator.tryFill).not.toHaveBeenCalled();

    const closed = setup(quote('0', '0', now), order({}), false);
    await closed.poller.onQuote(quote('12.02', '12.24', now), now);
    expect(closed.orchestrator.tryFill).not.toHaveBeenCalled();
  });

  it('ignores streamed quotes for other contracts', async () => {
    const { poller, orchestrator } = setup(quote('0', '0', now), order({}));
    await poller.onQuote({ ...quote('12.02', '12.24', now), symbol: 'AAPL261120C00345000' }, now);
    expect(orchestrator.tryFill).not.toHaveBeenCalled();
  });

  it('fills a pending market buy at the ask of a quote that came after the order', async () => {
    const { poller, orchestrator } = setup(quote('12.02', '12.24', now), order({}));
    await poller.poll(now);
    expect(orchestrator.tryFill).toHaveBeenCalledWith(expect.objectContaining({ id: 'o1' }), OPTION, D('12.24'));
  });

  it('ignores quotes from before the order was placed', async () => {
    const { poller, orchestrator } = setup(quote('12.02', '12.24', new Date('2026-10-15T15:40:00Z')), order({}));
    await poller.poll(now);
    expect(orchestrator.tryFill).not.toHaveBeenCalled();
  });

  it('fills a limit buy only once the ask reaches the limit', async () => {
    const waiting = setup(quote('12.02', '12.24', now), order({ type: 'LIMIT', limitPrice: D('12') }));
    await waiting.poller.poll(now);
    expect(waiting.orchestrator.tryFill).not.toHaveBeenCalled();

    const reached = setup(quote('11.80', '11.95', now), order({ type: 'LIMIT', limitPrice: D('12') }));
    await reached.poller.poll(now);
    expect(reached.orchestrator.tryFill).toHaveBeenCalledWith(expect.anything(), OPTION, D('11.95'));
  });

  it('fills a limit sell once the bid reaches the limit', async () => {
    const { poller, orchestrator } = setup(quote('13.10', '13.40', now), order({ side: 'SELL', type: 'LIMIT', limitPrice: D('13') }));
    await poller.poll(now);
    expect(orchestrator.tryFill).toHaveBeenCalledWith(expect.anything(), OPTION, D('13.1'));
  });
});

import { Prisma } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { SupabaseTokenVerifier } from '../../common/auth/supabase-token.verifier';
import { MarketSubscriptions } from '../market-subscriptions.service';
import { OptionQuoteCache } from '../options/option-quote-cache';
import { OptionQuote } from '../options/option-types';
import { PriceCache } from '../price-cache';
import { MAX_OPTIONS_PER_CLIENT, PriceGateway } from './price.gateway';

const D = (v: string) => new Prisma.Decimal(v);
const occ = (i: number) => `AAPL261016C${String(342500 + i * 2500).padStart(8, '0')}`;
const liveQuote: OptionQuote = { symbol: occ(0), bid: D('2.26'), ask: D('2.34'), mark: D('2.3'), at: new Date('2026-10-15T19:26:06Z'), bidSize: 63, askSize: 1 };

function setup(optionQuote?: OptionQuote) {
  const hold = jest.fn();
  const gateway = new PriceGateway(
    {} as SupabaseTokenVerifier,
    { hold } as unknown as MarketSubscriptions,
    { get: () => undefined } as unknown as PriceCache,
    { get: (symbol: string) => (optionQuote && symbol === optionQuote.symbol ? optionQuote : undefined) } as unknown as OptionQuoteCache,
  );
  const client = { data: { symbols: new Set<string>() }, join: jest.fn(), emit: jest.fn() } as unknown as Socket;
  return { hold, gateway, client };
}

describe('PriceGateway', () => {
  it('caps the number of symbols one client can subscribe to', () => {
    const { hold, gateway, client } = setup();
    const symbols = Array.from({ length: 60 }, (_, i) => `S${i}`);

    gateway.onSubscribe(client, { symbols });
    gateway.onSubscribe(client, { symbols: ['EXTRA'] });

    expect(hold).toHaveBeenCalledTimes(50);
    expect((client.data.symbols as Set<string>).has('EXTRA')).toBe(false);
  });

  it('caps option contracts separately from stocks', () => {
    const { hold, gateway, client } = setup();
    gateway.onSubscribe(client, { symbols: Array.from({ length: 50 }, (_, i) => `S${i}`) });
    gateway.onSubscribe(client, { symbols: Array.from({ length: MAX_OPTIONS_PER_CLIENT + 5 }, (_, i) => occ(i)) });

    expect(hold).toHaveBeenCalledTimes(50 + MAX_OPTIONS_PER_CLIENT);
  });

  it('sends the latest streamed option quote on subscribe and on every update', () => {
    const { gateway, client } = setup(liveQuote);
    gateway.onSubscribe(client, { symbols: [occ(0).toLowerCase()] });
    const message = { symbol: occ(0), bid: '2.26', ask: '2.34', mark: '2.3', bidSize: 63, askSize: 1, at: '2026-10-15T19:26:06.000Z' };
    expect(client.emit).toHaveBeenCalledWith('option', message);

    const emit = jest.fn();
    const to = jest.fn().mockReturnValue({ emit });
    Object.assign(gateway, { server: { to } as unknown as Server });
    gateway.onOptionQuote(liveQuote);
    expect(to).toHaveBeenCalledWith(occ(0));
    expect(emit).toHaveBeenCalledWith('option', message);
  });
});

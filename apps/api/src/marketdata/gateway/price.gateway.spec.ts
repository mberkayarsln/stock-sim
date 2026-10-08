import { Socket } from 'socket.io';
import { SupabaseTokenVerifier } from '../../common/auth/supabase-token.verifier';
import { MarketSubscriptions } from '../market-subscriptions.service';
import { PriceCache } from '../price-cache';
import { PriceGateway } from './price.gateway';

describe('PriceGateway', () => {
  it('caps the number of symbols one client can subscribe to', () => {
    const hold = jest.fn();
    const gateway = new PriceGateway(
      {} as SupabaseTokenVerifier,
      { hold } as unknown as MarketSubscriptions,
      { get: () => undefined } as unknown as PriceCache,
    );
    const client = { data: { symbols: new Set<string>() }, join: jest.fn(), emit: jest.fn() } as unknown as Socket;
    const symbols = Array.from({ length: 60 }, (_, i) => `S${i}`);

    gateway.onSubscribe(client, { symbols });
    gateway.onSubscribe(client, { symbols: ['EXTRA'] });

    expect(hold).toHaveBeenCalledTimes(50);
    expect((client.data.symbols as Set<string>).has('EXTRA')).toBe(false);
  });
});

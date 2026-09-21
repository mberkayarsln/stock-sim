import { SupabaseTokenVerifier } from '../../user/auth/supabase-token-verifier';
import { GatewaySubscriptionRegistry } from './gateway-subscription.registry';
import { PriceGateway } from './price.gateway';

function client() {
  return {
    data: {} as any,
    emit: jest.fn(),
    join: jest.fn(),
    leave: jest.fn(),
    disconnect: jest.fn(),
    handshake: { auth: { token: 'tok' }, headers: {}, query: {} },
  } as any;
}

function setup() {
  const verifier = {
    verify: jest.fn().mockResolvedValue({ supabaseId: 's1', email: 'a@b.com' }),
  } as unknown as SupabaseTokenVerifier;
  const registry = {
    acquire: jest.fn(),
    release: jest.fn(),
  } as unknown as GatewaySubscriptionRegistry;
  return { gateway: new PriceGateway(verifier, registry), verifier, registry };
}

describe('PriceGateway', () => {
  it('authenticates connection and seeds symbol set', async () => {
    const { gateway } = setup();
    const c = client();
    await gateway.handleConnection(c);
    expect(c.data.userId).toBe('s1');
    expect(c.data.symbols).toBeInstanceOf(Set);
    expect(c.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects on invalid token', async () => {
    const { gateway, verifier } = setup();
    (verifier.verify as jest.Mock).mockRejectedValue(new Error('bad'));
    const c = client();
    await gateway.handleConnection(c);
    expect(c.disconnect).toHaveBeenCalledWith(true);
  });

  it('subscribes symbols and acquires provider stream', async () => {
    const { gateway, registry } = setup();
    const c = client();
    await gateway.handleConnection(c);

    const res = gateway.onSubscribe(c, {
      symbols: [{ exchange: 'XNAS', symbol: 'AAPL' }],
    });

    expect(res.subscribed).toEqual(['XNAS:AAPL']);
    expect(registry.acquire).toHaveBeenCalledTimes(1);
    expect(c.join).toHaveBeenCalledWith('XNAS:AAPL');
  });

  it('rejects an invalid symbol with reason', async () => {
    const { gateway, registry } = setup();
    const c = client();
    await gateway.handleConnection(c);

    gateway.onSubscribe(c, { symbols: [{ exchange: '', symbol: 'AAPL' }] });

    expect(registry.acquire).not.toHaveBeenCalled();
    expect(c.emit).toHaveBeenCalledWith(
      'subscribe_error',
      expect.objectContaining({ reason: 'Invalid symbol' }),
    );
  });

  it('enforces the 30-symbol limit and names the rejected symbol', async () => {
    const { gateway, registry } = setup();
    const c = client();
    await gateway.handleConnection(c);
    for (let i = 0; i < 30; i++) {
      c.data.symbols.add(`XNAS:S${i}`);
    }

    gateway.onSubscribe(c, { symbols: [{ exchange: 'XNAS', symbol: 'AAPL' }] });

    expect(registry.acquire).not.toHaveBeenCalled();
    const call = (c.emit as jest.Mock).mock.calls.find(
      (a) => a[0] === 'subscribe_error',
    );
    expect(call[1].symbol).toBe('XNAS:AAPL');
    expect(call[1].reason).toContain('limit (30)');
  });

  it('releases subscriptions on disconnect', async () => {
    const { gateway, registry } = setup();
    const c = client();
    await gateway.handleConnection(c);
    gateway.onSubscribe(c, {
      symbols: [{ exchange: 'XNAS', symbol: 'AAPL' }],
    });

    gateway.handleDisconnect(c);

    expect(registry.release).toHaveBeenCalledWith('XNAS:AAPL');
  });
});

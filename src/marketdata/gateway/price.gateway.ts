import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SymbolId } from '../../instrument/domain/symbol-id';
import { SupabaseTokenVerifier } from '../../user/auth/supabase-token-verifier';
import { Quote } from '../provider/market-data-provider.interface';
import { GatewaySubscriptionRegistry } from './gateway-subscription.registry';

const MAX_SYMBOLS = 30;

interface SymbolRef {
  exchange: string;
  symbol: string;
}

@WebSocketGateway({ namespace: '/prices', cors: { origin: '*' } })
export class PriceGateway implements OnGatewayConnection {
  private readonly logger = new Logger(PriceGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly verifier: SupabaseTokenVerifier,
    private readonly registry: GatewaySubscriptionRegistry,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        throw new Error('Missing token');
      }
      const claims = await this.verifier.verify(token);
      client.data.userId = claims.supabaseId;
      client.data.symbols = new Set<string>();
    } catch (error) {
      this.logger.warn(`WS auth failed: ${String(error)}`);
      client.emit('subscribe_error', { reason: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const symbols: Set<string> | undefined = client.data.symbols;
    if (!symbols) {
      return;
    }
    for (const key of symbols) {
      this.registry.release(key);
    }
    symbols.clear();
  }

  @SubscribeMessage('subscribe')
  onSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { symbols?: SymbolRef[] },
  ): { subscribed: string[] } {
    const symbols: Set<string> = client.data.symbols ?? new Set();
    const subscribed: string[] = [];

    for (const ref of body?.symbols ?? []) {
      let symbolId: SymbolId;
      try {
        symbolId = SymbolId.of(ref.exchange, ref.symbol);
      } catch {
        client.emit('subscribe_error', {
          symbol: `${ref?.exchange}:${ref?.symbol}`,
          reason: 'Invalid symbol',
        });
        continue;
      }

      const key = symbolId.key;
      if (symbols.has(key)) {
        continue;
      }
      if (symbols.size >= MAX_SYMBOLS) {
        client.emit('subscribe_error', {
          symbol: key,
          reason: `Subscription limit (${MAX_SYMBOLS}) reached; ${key} not subscribed`,
        });
        continue;
      }

      symbols.add(key);
      void client.join(key);
      this.registry.acquire(symbolId, (quote) => this.push(key, quote));
      subscribed.push(key);
    }

    return { subscribed };
  }

  @SubscribeMessage('unsubscribe')
  onUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { symbols?: SymbolRef[] },
  ): void {
    const symbols: Set<string> | undefined = client.data.symbols;
    if (!symbols) {
      return;
    }
    for (const ref of body?.symbols ?? []) {
      let key: string;
      try {
        key = SymbolId.of(ref.exchange, ref.symbol).key;
      } catch {
        continue;
      }
      if (symbols.delete(key)) {
        void client.leave(key);
        this.registry.release(key);
      }
    }
  }

  private push(key: string, quote: Quote): void {
    this.server.to(key).emit('price', {
      exchange: quote.symbolId.exchange,
      symbol: quote.symbolId.symbol,
      price: quote.price.toString(),
      at: quote.at.toISOString(),
    });
  }

  private extractToken(client: Socket): string | null {
    const auth = client.handshake.auth?.token as string | undefined;
    if (auth) {
      return auth;
    }
    const header = client.handshake.headers?.authorization;
    if (header?.startsWith('Bearer ')) {
      return header.slice(7);
    }
    const query = client.handshake.query?.token;
    return typeof query === 'string' ? query : null;
  }
}

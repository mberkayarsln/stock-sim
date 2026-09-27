import { Inject, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SupabaseTokenVerifier } from '../../common/auth/supabase-token.verifier';
import { Quote } from '../domain/quote';
import { PriceCache } from '../price-cache';
import { PRICE_TICK } from '../events';
import { MARKET_DATA_PROVIDER, MarketDataProvider } from '../provider/market-data-provider.interface';
import { SubscriptionRegistry } from './subscription.registry';

interface QuoteMessage {
  symbol: string;
  price: string;
  at: string;
}

function toMessage(quote: Quote): QuoteMessage {
  return { symbol: quote.symbol, price: quote.price.toString(), at: quote.at.toISOString() };
}

@WebSocketGateway({ namespace: 'prices', cors: { origin: '*' } })
export class PriceGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() private readonly server!: Server;
  private readonly logger = new Logger(PriceGateway.name);

  constructor(
    private readonly verifier: SupabaseTokenVerifier,
    private readonly registry: SubscriptionRegistry,
    private readonly cache: PriceCache,
    @Inject(MARKET_DATA_PROVIDER) private readonly provider: MarketDataProvider,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      (client.handshake.query?.token as string | undefined);
    if (!token) {
      client.disconnect();
      return;
    }
    try {
      await this.verifier.verify(token);
      client.data.symbols = new Set<string>();
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    const symbols: Set<string> | undefined = client.data.symbols;
    if (!symbols) {
      return;
    }
    for (const symbol of symbols) {
      if (this.registry.release(symbol)) {
        this.provider.unsubscribe([symbol]);
      }
    }
  }

  @SubscribeMessage('subscribe')
  onSubscribe(@ConnectedSocket() client: Socket, @MessageBody() body: { symbols?: string[] }): void {
    const symbols: Set<string> = client.data.symbols ?? new Set<string>();
    const requested = (body?.symbols ?? []).map((s) => s.toUpperCase());
    for (const symbol of requested) {
      if (symbols.has(symbol)) {
        continue;
      }
      symbols.add(symbol);
      void client.join(symbol);
      if (this.registry.acquire(symbol)) {
        this.provider.subscribe([symbol]);
      }
      const cached = this.cache.get(symbol);
      if (cached) {
        client.emit('price', toMessage(cached));
      }
    }
    client.data.symbols = symbols;
  }

  @SubscribeMessage('unsubscribe')
  onUnsubscribe(@ConnectedSocket() client: Socket, @MessageBody() body: { symbols?: string[] }): void {
    const symbols: Set<string> | undefined = client.data.symbols;
    if (!symbols) {
      return;
    }
    for (const symbol of (body?.symbols ?? []).map((s) => s.toUpperCase())) {
      if (!symbols.delete(symbol)) {
        continue;
      }
      void client.leave(symbol);
      if (this.registry.release(symbol)) {
        this.provider.unsubscribe([symbol]);
      }
    }
  }

  @OnEvent(PRICE_TICK)
  onTick(quote: Quote): void {
    if (!this.server) {
      return;
    }
    this.server.to(quote.symbol.toUpperCase()).emit('price', toMessage(quote));
  }
}

import { Logger } from '@nestjs/common';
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
import { MarketSubscriptions } from '../market-subscriptions.service';

interface QuoteMessage {
  symbol: string;
  price: string;
  at: string;
}

const MAX_SYMBOLS_PER_CLIENT = 50;

function toMessage(quote: Quote): QuoteMessage {
  return { symbol: quote.symbol, price: quote.price.toString(), at: quote.at.toISOString() };
}

@WebSocketGateway({ namespace: 'prices', cors: { origin: '*' } })
export class PriceGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() private readonly server!: Server;
  private readonly logger = new Logger(PriceGateway.name);

  constructor(
    private readonly verifier: SupabaseTokenVerifier,
    private readonly subscriptions: MarketSubscriptions,
    private readonly cache: PriceCache,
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
      this.subscriptions.release(symbol);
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
      if (symbols.size >= MAX_SYMBOLS_PER_CLIENT) {
        break;
      }
      symbols.add(symbol);
      void client.join(symbol);
      this.subscriptions.hold(symbol);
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
      this.subscriptions.release(symbol);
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

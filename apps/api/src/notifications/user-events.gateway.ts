import { OnEvent } from '@nestjs/event-emitter';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SupabaseTokenVerifier } from '../common/auth/supabase-token.verifier';
import { UserService } from '../user/user.service';
import { ORDER_FILLED, OrderFilledEvent } from '../matching/events';
import { LEADERBOARD_UPDATED } from '../leaderboard/leaderboard.events';

const room = (userId: string) => `user:${userId}`;

@WebSocketGateway({ namespace: 'events', cors: { origin: '*' } })
export class UserEventsGateway implements OnGatewayConnection {
  @WebSocketServer() private readonly server!: Server;

  constructor(
    private readonly verifier: SupabaseTokenVerifier,
    private readonly users: UserService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = client.handshake.auth?.token as string | undefined;
    if (!token) {
      client.disconnect();
      return;
    }
    try {
      const identity = await this.verifier.verify(token);
      const { id } = await this.users.ensureUser(identity.supabaseId, identity.email, {
        firstName: identity.firstName,
        lastName: identity.lastName,
      }, identity.guest);
      await client.join(room(id));
    } catch {
      client.disconnect();
    }
  }

  @OnEvent(ORDER_FILLED)
  onFilled(event: OrderFilledEvent): void {
    this.server.to(room(event.userId)).emit('order.filled', { orderId: event.orderId });
  }

  @OnEvent(LEADERBOARD_UPDATED)
  onLeaderboardUpdated(): void {
    this.server?.emit('leaderboard.updated');
  }

  notificationCreated(userId: string): void {
    this.server?.to(room(userId)).emit('notification.created');
  }
}

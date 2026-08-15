import { Injectable } from '@nestjs/common';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../../auth/auth.service.js';
import { isTrustedWebOrigin } from '../../security/trusted-origin.js';

const messageCors = {
  credentials: true,
  origin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
    if (!origin || isTrustedWebOrigin(origin)) callback(null, true);
    else callback(new Error('请求来源不受信任'));
  },
};

@Injectable()
@WebSocketGateway({ namespace: '/messages', cors: messageCors })
export class MessageGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;

  constructor(private readonly auth: AuthService) {}

  async handleConnection(client: Socket) {
    const cookie = client.handshake.headers.cookie ?? '';
    const token = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('bph_access='))?.slice('bph_access='.length)
      ?? (typeof client.handshake.auth.token === 'string' ? client.handshake.auth.token : undefined);
    if (!token) return client.disconnect(true);
    try {
      const session = await this.auth.authenticate(decodeURIComponent(token));
      await client.join(`user:${session.user.id}`);
      client.emit('ready', { userId: session.user.id });
    } catch {
      client.disconnect(true);
    }
  }

  notify(userIds: string[], payload: unknown) {
    if (!this.server) return;
    for (const userId of userIds) this.server.to(`user:${userId}`).emit('message:new', payload);
  }
}

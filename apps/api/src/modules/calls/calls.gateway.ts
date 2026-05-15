import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { CallsService } from './calls.service';

@WebSocketGateway({
  namespace: '/calls',
  cors: { origin: '*', credentials: true },
})
export class CallsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(CallsGateway.name);
  private userSockets = new Map<string, Set<string>>();

  constructor(private callsService: CallsService) {}

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    const orgId = client.handshake.query.orgId as string;

    if (userId) {
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)!.add(client.id);
      client.join(`org:${orgId}`);
      client.join(`user:${userId}`);
    }

    this.logger.log(`Call WS client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId)!.delete(client.id);
      if (this.userSockets.get(userId)!.size === 0) {
        this.userSockets.delete(userId);
      }
    }
    this.logger.log(`Call WS client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe:call')
  handleSubscribeCall(@ConnectedSocket() client: Socket, @MessageBody() callId: string) {
    client.join(`call:${callId}`);
    return { event: 'subscribed', data: { callId } };
  }

  @SubscribeMessage('unsubscribe:call')
  handleUnsubscribeCall(@ConnectedSocket() client: Socket, @MessageBody() callId: string) {
    client.leave(`call:${callId}`);
    return { event: 'unsubscribed', data: { callId } };
  }

  emitCallStatus(callId: string, data: { status: string; duration?: number; timestamp: string }) {
    this.server.to(`call:${callId}`).emit('call.status', { callId, ...data });
  }

  emitTranscript(callId: string, data: { text: string; isFinal: boolean; speaker?: string }) {
    this.server.to(`call:${callId}`).emit('call.transcript', { callId, ...data });
  }

  emitSummary(callId: string, data: { summary: string; leadScore?: number; sentiment?: string }) {
    this.server.to(`call:${callId}`).emit('call.summary', { callId, ...data });
  }

  emitToOrg(orgId: string, event: string, data: any) {
    this.server.to(`org:${orgId}`).emit(event, data);
  }

  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }
}

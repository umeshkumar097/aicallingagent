import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  namespace: '/whatsapp',
  cors: { origin: '*', credentials: true },
})
export class WhatsAppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WhatsAppGateway.name);

  handleConnection(client: Socket) {
    const orgId = client.handshake.query.orgId as string;
    if (orgId) {
      client.join(`whatsapp:${orgId}`);
    }
    this.logger.log(`WhatsApp WS client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`WhatsApp WS client disconnected: ${client.id}`);
  }

  emitNewMessage(orgId: string, data: any) {
    this.server.to(`whatsapp:${orgId}`).emit('whatsapp.new_message', data);
  }

  emitConversationUpdate(orgId: string, data: any) {
    this.server.to(`whatsapp:${orgId}`).emit('whatsapp.conversation_update', data);
  }
}

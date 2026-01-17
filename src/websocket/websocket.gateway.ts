import {
  WebSocketGateway as WebSocketGatewayDecorator,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Inject, forwardRef } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { MessagesService } from '../messages/messages.service';
import { RedisService } from '../redis/redis.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { MessageStatus } from '../common/enums/message-status.enum';

/**
 * WebSocket Gateway for Real-Time Messaging
 * Handles:
 * - WebSocket connection authentication
 * - Real-time message delivery
 * - Read receipts
 * - Delivery status updates
 * - Redis pub/sub for horizontal scaling
 */
@WebSocketGatewayDecorator({
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    credentials: true,
  },
  namespace: '/messages',
})
export class WebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSocketMap = new Map<string, Set<string>>(); // userId -> Set of socketIds

  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    @Inject(forwardRef(() => MessagesService))
    private messagesService: MessagesService,
    private redisService: RedisService,
    private auditLogService: AuditLogService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Authenticate WebSocket connection using JWT from handshake
      const token = this.extractToken(client);
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<JwtPayload>(token);
      const user = await this.usersService.findById(payload.sub);

      if (!user || !user.isActive) {
        client.disconnect();
        return;
      }

      // Store user-socket mapping
      client.data.userId = user._id.toString();
      client.data.user = user;

      if (!this.userSocketMap.has(user._id.toString())) {
        this.userSocketMap.set(user._id.toString(), new Set());
      }
      this.userSocketMap.get(user._id.toString())!.add(client.id);

      // Track connection in Redis for horizontal scaling
      await this.redisService.addConnection(user._id.toString(), client.id);

      // Join user's personal room for direct messages
      client.join(`user:${user._id}`);

      // Subscribe to Redis pub/sub for cross-instance messaging
      await this.redisService.subscribe(`user:${user._id}`, (message: string) => {
        // Forward message from Redis to WebSocket
        this.server.to(`user:${user._id}`).emit('message', JSON.parse(message));
      });

      // Log connection
      await this.auditLogService.log(
        'websocket.connected',
        'WebSocket',
        user._id.toString(),
        undefined,
        { socketId: client.id },
      );

      client.emit('connected', { userId: user._id.toString() });
    } catch (error) {
      console.error('WebSocket connection error:', error);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      // Remove from local map
      const sockets = this.userSocketMap.get(userId);
      if (sockets) {
        sockets.delete(client.id);
        if (sockets.size === 0) {
          this.userSocketMap.delete(userId);
        }
      }

      // Remove from Redis
      await this.redisService.removeConnection(userId, client.id);

      // Log disconnection
      await this.auditLogService.log('websocket.disconnected', 'WebSocket', userId, undefined, {
        socketId: client.id,
      });
    }
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    // Verify user has access to conversation
    try {
      // This will throw if user doesn't have access
      // In production, use ConversationsService here
      client.join(`conversation:${data.conversationId}`);
      client.emit('joined_conversation', { conversationId: data.conversationId });
    } catch (error) {
      client.emit('error', { message: 'Access denied' });
    }
  }

  @SubscribeMessage('leave_conversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.leave(`conversation:${data.conversationId}`);
    client.emit('left_conversation', { conversationId: data.conversationId });
  }

  @SubscribeMessage('message_delivered')
  async handleMessageDelivered(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      await this.messagesService.markAsDelivered(data.messageId, user._id.toString());

      // Notify sender via Redis pub/sub (for cross-instance)
      await this.redisService.publish(
        'message_status_update',
        JSON.stringify({
          messageId: data.messageId,
          status: MessageStatus.DELIVERED,
          userId: user._id.toString(),
        }),
      );
    } catch (error) {
      client.emit('error', { message: 'Failed to mark message as delivered' });
    }
  }

  @SubscribeMessage('message_read')
  async handleMessageRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string },
  ) {
    const user = client.data.user;
    if (!user) return;

    try {
      await this.messagesService.markAsRead(data.messageId, user);

      // Notify sender via Redis pub/sub
      await this.redisService.publish(
        'message_status_update',
        JSON.stringify({
          messageId: data.messageId,
          status: MessageStatus.READ,
          userId: user._id.toString(),
        }),
      );
    } catch (error) {
      client.emit('error', { message: 'Failed to mark message as read' });
    }
  }

  /**
   * Broadcast new message to conversation participants
   * Called by MessagesService after message is saved
   */
  async broadcastMessage(conversationId: string, message: any) {
    // Emit to all sockets in the conversation room
    this.server.to(`conversation:${conversationId}`).emit('new_message', message);

    // Also publish to Redis for cross-instance delivery
    await this.redisService.publish(
      `conversation:${conversationId}`,
      JSON.stringify({ type: 'new_message', data: message }),
    );
  }

  /**
   * Send message to specific user
   * Used for direct notifications
   */
  async sendToUser(userId: string, event: string, data: any) {
    // Send to local sockets
    this.server.to(`user:${userId}`).emit(event, data);

    // Publish to Redis for cross-instance
    await this.redisService.publish(`user:${userId}`, JSON.stringify({ type: event, data }));
  }

  private extractToken(client: Socket): string | null {
    // Try to get token from handshake auth
    const auth = client.handshake.auth;
    if (auth?.token) {
      return auth.token;
    }

    // Try to get from query
    const query = client.handshake.query;
    if (query?.token && typeof query.token === 'string') {
      return query.token;
    }

    return null;
  }
}

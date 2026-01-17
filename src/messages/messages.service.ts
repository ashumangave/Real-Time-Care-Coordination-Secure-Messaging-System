import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Message, MessageDocument } from './schemas/message.schema';
import { CreateMessageDto } from './dto/create-message.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { MessageStatus } from '../common/enums/message-status.enum';
import { ConversationsService } from '../conversations/conversations.service';
import { WebSocketGateway as WebSocketGatewayService } from '../websocket/websocket.gateway';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    private conversationsService: ConversationsService,
    @Inject(forwardRef(() => WebSocketGatewayService))
    private webSocketGateway: WebSocketGatewayService,
  ) {}

  async create(createDto: CreateMessageDto, user: UserDocument): Promise<MessageDocument> {
    // Verify conversation exists and user has access
    const conversation = await this.conversationsService.findOne(createDto.conversationId, user);

    // Check idempotency
    if (createDto.idempotencyKey) {
      const existing = await this.messageModel.findOne({
        idempotencyKey: createDto.idempotencyKey,
      });
      if (existing) {
        return existing;
      }
    }

    // Build delivery status for all participants except sender
    const participants = conversation.participants as any[];
    const deliveryStatus = participants
      .filter((p) => !p._id.equals(user._id))
      .map((p) => ({
        userId: p._id,
        status: MessageStatus.PENDING,
      }));

    const message = new this.messageModel({
      conversationId: new Types.ObjectId(createDto.conversationId),
      senderId: user._id,
      content: createDto.content,
      status: MessageStatus.PENDING,
      deliveryStatus,
      replyTo: createDto.replyTo ? new Types.ObjectId(createDto.replyTo) : undefined,
      attachments: createDto.attachments,
      idempotencyKey: createDto.idempotencyKey || uuidv4(),
    });

    const savedMessage = await message.save();

    // Update conversation's last message
    await this.conversationsService.updateLastMessage(conversation._id, savedMessage._id);

    // Broadcast message via WebSocket for real-time delivery
    const populatedMessage = await this.messageModel
      .findById(savedMessage._id)
      .populate('senderId', 'firstName lastName email role')
      .exec();

    await this.webSocketGateway.broadcastMessage(createDto.conversationId, populatedMessage);

    return savedMessage;
  }

  async findAll(
    conversationId: string,
    user: UserDocument,
    limit = 50,
    before?: string,
  ): Promise<MessageDocument[]> {
    // Verify access
    await this.conversationsService.findOne(conversationId, user);

    const query: any = {
      conversationId: new Types.ObjectId(conversationId),
      isDeleted: false,
    };

    if (before) {
      query._id = { $lt: new Types.ObjectId(before) };
    }

    return this.messageModel
      .find(query)
      .populate('senderId', 'firstName lastName email role')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  async findOne(id: string, user: UserDocument): Promise<MessageDocument> {
    const message = await this.messageModel
      .findById(id)
      .populate('senderId', 'firstName lastName email role')
      .populate('conversationId')
      .exec();

    if (!message || message.isDeleted) {
      throw new NotFoundException('Message not found');
    }

    // Verify user has access to conversation
    await this.conversationsService.findOne(message.conversationId.toString(), user);

    return message;
  }

  async markAsDelivered(messageId: string, userId: string): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    const delivery = message.deliveryStatus.find((d) =>
      d.userId.equals(new Types.ObjectId(userId)),
    );

    if (delivery) {
      delivery.status = MessageStatus.DELIVERED;
      delivery.deliveredAt = new Date();
    }

    // Update overall message status if all delivered
    const allDelivered = message.deliveryStatus.every(
      (d) => d.status === MessageStatus.DELIVERED || d.status === MessageStatus.READ,
    );
    if (allDelivered && message.status !== MessageStatus.READ) {
      message.status = MessageStatus.DELIVERED;
    }

    return message.save();
  }

  async markAsRead(messageId: string, user: UserDocument): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Verify access
    await this.conversationsService.findOne(message.conversationId.toString(), user);

    const delivery = message.deliveryStatus.find((d) => d.userId.equals(user._id));

    if (delivery) {
      delivery.status = MessageStatus.READ;
      delivery.readAt = new Date();
    }

    // Update overall message status
    const allRead = message.deliveryStatus.every((d) => d.status === MessageStatus.READ);
    if (allRead) {
      message.status = MessageStatus.READ;
    }

    return message.save();
  }

  async softDelete(messageId: string, user: UserDocument): Promise<MessageDocument> {
    const message = await this.findOne(messageId, user);

    // Only sender or admin can delete
    if (!message.senderId.equals(user._id) && user.role !== 'admin') {
      throw new ForbiddenException('Only sender can delete message');
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.deletedBy = user._id;

    return message.save();
  }
}

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { MessageStatus } from '../../common/enums/message-status.enum';

export type MessageDocument = Message & Document;

/**
 * Message schema
 * Stores individual messages with delivery tracking
 * HIPAA Note: Message content should be encrypted at rest
 */
@Schema({ timestamps: true, collection: 'messages' })
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true })
  conversationId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  senderId: Types.ObjectId;

  @Prop({ required: true })
  content: string;

  @Prop({ type: String, enum: MessageStatus, default: MessageStatus.PENDING })
  status: MessageStatus;

  // Delivery tracking per recipient
  @Prop({
    type: [
      {
        userId: { type: Types.ObjectId, ref: 'User' },
        status: { type: String, enum: MessageStatus },
        deliveredAt: Date,
        readAt: Date,
      },
    ],
    default: [],
  })
  deliveryStatus: Array<{
    userId: Types.ObjectId;
    status: MessageStatus;
    deliveredAt?: Date;
    readAt?: Date;
  }>;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Message' }] })
  replyTo?: Types.ObjectId; // For threaded replies

  @Prop({ type: [{ type: String }] })
  attachments?: string[]; // URLs to encrypted attachments in S3

  @Prop({ default: false })
  isDeleted: boolean; // Soft delete

  @Prop()
  deletedAt?: Date;

  @Prop()
  deletedBy?: Types.ObjectId;

  // For idempotency
  @Prop({ unique: true, sparse: true })
  idempotencyKey?: string;

  // Metadata
  createdAt?: Date;
  updatedAt?: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Indexes for performance
MessageSchema.index({ conversationId: 1, createdAt: -1 }); // For conversation message queries
MessageSchema.index({ senderId: 1 });
MessageSchema.index({ status: 1 });
MessageSchema.index({ 'deliveryStatus.userId': 1 });
MessageSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
MessageSchema.index({ isDeleted: 1 });


import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ConversationType } from '../../common/enums/conversation-type.enum';

export type ConversationDocument = Conversation & Document;

/**
 * Conversation schema
 * Represents a messaging thread between users
 * Can be 1:1 or group (care team) conversations
 */
@Schema({ timestamps: true, collection: 'conversations' })
export class Conversation {
  @Prop({ required: true, enum: ConversationType })
  type: ConversationType;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], required: true })
  participants: Types.ObjectId[]; // User IDs

  @Prop()
  title?: string; // For group conversations

  @Prop({ type: Types.ObjectId, ref: 'CareTeam' })
  careTeamId?: Types.ObjectId; // Link to care team if applicable

  @Prop()
  patientId?: string; // Patient context for the conversation

  @Prop()
  encounterId?: string; // Link to specific patient encounter/visit

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ default: false })
  isArchived: boolean;

  @Prop()
  archivedAt?: Date;

  @Prop({ default: false })
  isDeleted: boolean; // Soft delete

  @Prop()
  deletedAt?: Date;

  // Last message metadata for sorting
  @Prop()
  lastMessageAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'Message' })
  lastMessageId?: Types.ObjectId;

  // Metadata
  createdAt?: Date;
  updatedAt?: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

// Indexes for performance
ConversationSchema.index({ participants: 1 });
ConversationSchema.index({ type: 1 });
ConversationSchema.index({ careTeamId: 1 });
ConversationSchema.index({ patientId: 1 });
ConversationSchema.index({ encounterId: 1 });
ConversationSchema.index({ isDeleted: 1, isArchived: 1 });
ConversationSchema.index({ lastMessageAt: -1 }); // For sorting by recent activity


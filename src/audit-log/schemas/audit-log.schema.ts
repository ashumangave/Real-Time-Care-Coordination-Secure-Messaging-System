import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuditLogDocument = AuditLog & Document;

/**
 * Audit Log schema
 * Critical for HIPAA compliance - tracks all user actions
 * Must be immutable and tamper-proof
 */
@Schema({ timestamps: true, collection: 'audit_logs' })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId; // User who performed the action

  @Prop({ required: true })
  action: string; // e.g., 'message.sent', 'conversation.created', 'user.login'

  @Prop({ required: true })
  resourceType: string; // e.g., 'Message', 'Conversation', 'User'

  @Prop()
  resourceId?: string; // ID of the affected resource

  @Prop({ type: Object })
  metadata?: Record<string, any>; // Additional context

  @Prop()
  ipAddress?: string;

  @Prop()
  userAgent?: string;

  @Prop({ required: true, default: Date.now })
  timestamp: Date;

  @Prop({ default: true })
  success: boolean; // Whether the action succeeded

  @Prop()
  errorMessage?: string; // If action failed

  // Metadata
  createdAt?: Date;
  updatedAt?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);

// Indexes for audit queries
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ resourceType: 1, resourceId: 1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ timestamp: -1 }); // For time-based queries
// Compound index for common audit queries
AuditLogSchema.index({ userId: 1, resourceType: 1, timestamp: -1 });


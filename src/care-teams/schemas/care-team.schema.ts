import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CareTeamDocument = CareTeam & Document;

/**
 * Care Team schema
 * Represents a care team with patients and clinicians
 * Used for group conversations and care coordination
 */
@Schema({ timestamps: true, collection: 'care_teams' })
export class CareTeam {
  @Prop({ required: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  patientId: Types.ObjectId; // The patient this team is caring for

  @Prop({
    type: [
      {
        userId: { type: Types.ObjectId, ref: 'User' },
        role: String, // e.g., 'primary_physician', 'nurse', 'coordinator'
        addedAt: { type: Date, default: Date.now },
      },
    ],
    required: true,
  })
  members: Array<{
    userId: Types.ObjectId;
    role: string;
    addedAt: Date;
  }>;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  deactivatedAt?: Date;

  // Metadata
  createdAt?: Date;
  updatedAt?: Date;
}

export const CareTeamSchema = SchemaFactory.createForClass(CareTeam);

// Indexes for performance
CareTeamSchema.index({ patientId: 1 });
CareTeamSchema.index({ 'members.userId': 1 });
CareTeamSchema.index({ isActive: 1 });
CareTeamSchema.index({ createdBy: 1 });


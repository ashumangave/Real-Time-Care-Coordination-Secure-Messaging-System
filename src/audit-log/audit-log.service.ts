import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

/**
 * Audit Log Service
 * Critical for HIPAA compliance - logs all user actions
 * Must be called for all sensitive operations
 */
@Injectable()
export class AuditLogService {
  constructor(
    @InjectModel(AuditLog.name)
    private auditLogModel: Model<AuditLogDocument>,
  ) {}

  async log(
    action: string,
    resourceType: string,
    userId?: string,
    resourceId?: string,
    metadata?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string,
    success = true,
    errorMessage?: string,
  ): Promise<AuditLogDocument> {
    const auditLog = new this.auditLogModel({
      userId: userId ? (userId as any) : undefined,
      action,
      resourceType,
      resourceId,
      metadata,
      ipAddress,
      userAgent,
      timestamp: new Date(),
      success,
      errorMessage,
    });

    return auditLog.save();
  }

  async findByUser(userId: string, limit = 100): Promise<AuditLogDocument[]> {
    return this.auditLogModel.find({ userId }).sort({ timestamp: -1 }).limit(limit).exec();
  }

  async findByResource(
    resourceType: string,
    resourceId: string,
    limit = 100,
  ): Promise<AuditLogDocument[]> {
    return this.auditLogModel
      .find({ resourceType, resourceId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }
}

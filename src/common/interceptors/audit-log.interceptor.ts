import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditLogService } from '../../audit-log/audit-log.service';

/**
 * Audit Log Interceptor
 * Automatically logs API requests for audit purposes
 * HIPAA Requirement: Track all access to PHI
 */
@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private auditLogService: AuditLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, user, ip, headers } = request;

    const action = `${method.toLowerCase()}.${url.split('/').pop()}`;
    const resourceType = this.getResourceType(url);
    const userId = user?._id?.toString();
    const ipAddress = ip || request.connection?.remoteAddress;
    const userAgent = headers['user-agent'];

    return next.handle().pipe(
      tap({
        next: async () => {
          // Log successful request
          await this.auditLogService.log(
            action,
            resourceType,
            userId,
            undefined,
            { url, method },
            ipAddress,
            userAgent,
            true,
          );
        },
        error: async (error) => {
          // Log failed request
          await this.auditLogService.log(
            action,
            resourceType,
            userId,
            undefined,
            { url, method, error: error.message },
            ipAddress,
            userAgent,
            false,
            error.message,
          );
        },
      }),
    );
  }

  private getResourceType(url: string): string {
    if (url.includes('/messages')) return 'Message';
    if (url.includes('/conversations')) return 'Conversation';
    if (url.includes('/care-teams')) return 'CareTeam';
    if (url.includes('/users')) return 'User';
    return 'Unknown';
  }
}


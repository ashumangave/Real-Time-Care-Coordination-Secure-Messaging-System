import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Global exception filter for consistent error responses
 * Important for HIPAA compliance - avoid leaking sensitive information
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    // Type guard for error objects
    const errorMessage =
      typeof message === 'string'
        ? message
        : (message as { message?: string })?.message || 'Internal server error';

    // Log full error details server-side (not exposed to client)
    console.error('Exception:', {
      status,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
      // In production, log to CloudWatch or similar
    });

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: errorMessage,
    });
  }
}


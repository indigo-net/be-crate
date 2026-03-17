import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { BusinessException } from "../errors/business.exception";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception?.getStatus() ?? 500;

    if (exception instanceof BusinessException) {
      response.status(status).json({
        success: false,
        error: {
          code: exception.errorCode,
          message: exception.message,
          details: exception.details,
        },
      });
    } else if (exception instanceof HttpException) {
      const STATUS_CODE_MAP: Record<number, string> = {
        400: 'VALIDATION_ERROR',
        401: 'UNAUTHORIZED',
        403: 'FORBIDDEN',
        404: 'NOT_FOUND',
      };

      const code = STATUS_CODE_MAP[status] || 'INTERNAL_SERVER_ERROR';
      response.status(status).json({
        success: false,
        error: {
          code,
          message: exception.message,
        }
      });
      
    } else {
      response.status(status).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal Server Error',
        }
      })
    }
  }
}
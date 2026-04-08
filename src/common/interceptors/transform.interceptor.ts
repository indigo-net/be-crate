import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, SuccessResponse<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'success' in data && typeof (data as Record<string, unknown>).success === 'boolean') {
          return data as unknown as SuccessResponse<T>;
        } else if (data && typeof data === 'object' && 'data' in data) {
          const { data: responseData, ...rest } = data as Record<string, unknown>;
          return {
            success: true as const,
            data: responseData as T,
            ...rest,
          };
        } else {
          return {
            success: true as const,
            data,
          };
        }
      }),
    );
  }
}

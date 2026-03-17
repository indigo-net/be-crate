import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler<any>,
  ): Observable<any> | Promise<Observable<any>> {
    return next.handle().pipe(
      map((data) => {
        if ('success' in data && typeof data.success === 'boolean') {
          return data;
        } else if ('data' in data) {
          const { data: responseData, ...rest } = data;
          return {
            success: true,
            data: responseData,
            ...rest,
          };
        } else {
          return {
            success: true,
            data,
          };
        }
      }),
    );
  }
}

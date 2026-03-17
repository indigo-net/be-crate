import { HttpException } from "@nestjs/common";

export class BusinessException extends HttpException {
  readonly errorCode: string;
  readonly details?: Record<string, unknown>;

  constructor(errorCode: string, message: string, statusCode: number, details?: Record<string, unknown>) {
    super(message, statusCode);
    this.errorCode = errorCode;
    this.details = details;
  }
}
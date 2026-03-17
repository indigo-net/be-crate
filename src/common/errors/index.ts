import { BusinessException } from "./business.exception";

export class Errors {
  static notFound(message: string, details?: Record<string, unknown>) {
    return new BusinessException("NOT_FOUND", message, 404, details);
  }

  static badRequest(message: string, details?: Record<string, unknown>) {
    return new BusinessException("BAD_REQUEST", message, 400, details);
  }

  static unauthorized(message: string, details?: Record<string, unknown>) {
    return new BusinessException("UNAUTHORIZED", message, 401, details);
  }

  static forbidden(message: string, details?: Record<string, unknown>) {
    return new BusinessException("FORBIDDEN", message, 403, details);
  }

  static internalServerError(message: string, details?: Record<string, unknown>) {
    return new BusinessException("INTERNAL_SERVER_ERROR", message, 500, details);
  }

  static businessRuleError(message: string, details?: Record<string, unknown>) {
    return new BusinessException("BUSINESS_RULE_ERROR", message, 422, details);
  }
}
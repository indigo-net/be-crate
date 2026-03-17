interface ApiResponse<T> {
  success: true;
  data: T;
}

interface ApiListResponse<T> {
  success: true;
  data: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type { ApiResponse, ApiListResponse, ApiErrorResponse };

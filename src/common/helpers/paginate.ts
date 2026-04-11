export interface PaginationParams {
  page: number;
  limit: number;
  total: number;
}

export function paginate<T>(data: T[], params: PaginationParams) {
  const { page, limit, total } = params;
  return {
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
    },
  };
}

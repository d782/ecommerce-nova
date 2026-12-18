export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta: PaginationMeta | null;
}

export class PaginatedResult<T> {
  readonly meta: PaginationMeta;

  constructor(
    public readonly data: T[],
    total: number,
    page: number,
    limit: number,
  ) {
    this.meta = {
      page,
      limit,
      total,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
    };
  }
}

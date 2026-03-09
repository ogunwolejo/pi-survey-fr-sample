/**
 * Pi Surveying Portal — Shared API types
 */

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface SortParams {
  sort?: string;
  order?: "asc" | "desc";
}

export interface FilterParams {
  [key: string]: string | string[] | number | boolean | undefined;
}

export interface ListQueryParams extends SortParams {
  page?: number;
  limit?: number;
}

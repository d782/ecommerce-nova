import type {
  ApiResponse,
  PaginationParams,
} from '../../../shared/api/api-response.types';
import { httpRequest } from '../../../shared/api/http-client';
import type {
  CreateProductPayload,
  Product,
  UpdateProductPayload,
} from '../types/product.types';

const PRODUCTS_PATH = '/products';

export const productsService = {
  getAll(
    params?: PaginationParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Product[]>> {
    return httpRequest<Product[]>(PRODUCTS_PATH, {
      query: {
        page: params?.page,
        limit: params?.limit,
      },
      signal,
    });
  },

  getById(id: string, signal?: AbortSignal): Promise<ApiResponse<Product>> {
    return httpRequest<Product>(`${PRODUCTS_PATH}/${id}`, { signal });
  },

  create(
    payload: CreateProductPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Product>> {
    return httpRequest<Product>(PRODUCTS_PATH, {
      method: 'POST',
      body: payload,
      signal,
    });
  },

  update(
    id: string,
    payload: UpdateProductPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<Product>> {
    return httpRequest<Product>(`${PRODUCTS_PATH}/${id}`, {
      method: 'PATCH',
      body: payload,
      signal,
    });
  },

  remove(id: string, signal?: AbortSignal): Promise<ApiResponse<null>> {
    return httpRequest<null>(`${PRODUCTS_PATH}/${id}`, {
      method: 'DELETE',
      signal,
    });
  },
};

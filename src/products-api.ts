import {
  Configuration,
  ProductsApi,
  type GetProductsIdResponse,
  type GetProductsResponse,
  type GetProductsStockResponse,
  type MobileGetProductsStockRequest,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { normalizeBasePath } from './sdk-client';

export interface ProductsApiClient {
  list(): Promise<GetProductsResponse>;
  getById(id: string): Promise<GetProductsIdResponse>;
  stock(params: MobileGetProductsStockRequest): Promise<GetProductsStockResponse>;
}

export type UnauthorizedHandler = () => void | Promise<void>;

/**
 * @description Creates a typed products adapter backed by the generated mobile SDK.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform adapters.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {ProductsApiClient} Authenticated products operations.
 */
export function createGeneratedProductsApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): ProductsApiClient {
  const productsApi = new ProductsApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  const safelyCall = async <T>(request: Promise<T>): Promise<T> => {
    try {
      return await request;
    } catch (error) {
      if (isUnauthorizedResponse(error)) await onUnauthorized?.();
      throw error;
    }
  };

  return {
    list: () => safelyCall(productsApi.mobileGetProducts()),
    getById: (id) => safelyCall(productsApi.mobileGetProductsById({ id })),
    stock: (params) => safelyCall(productsApi.mobileGetProductsStock(params)),
  };
}

/**
 * @description Detects generated SDK authorization failures without reading response bodies.
 * @param {unknown} error - Generated SDK failure.
 * @returns {boolean} Whether the response status requires local session expiry.
 */
export function isUnauthorizedResponse(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const response = 'response' in error ? error.response : undefined;
  if (!response || typeof response !== 'object' || !('status' in response)) return false;
  const status = response.status;
  return status === 401 || status === 403;
}

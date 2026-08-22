import type {
  GetProductsResponse,
  GetProductsStockResponse,
  MobileGetProductsStockRequest,
} from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';

export interface ProductSurfaceData {
  products: GetProductsResponse | null;
  stock: GetProductsStockResponse | null;
}

export interface ProductSurfaceErrors {
  products: Error | null;
  stock: Error | null;
}

export interface ProductSurfaceResult {
  data: ProductSurfaceData;
  errors: ProductSurfaceErrors;
}

/**
 * @description Loads product catalog and optional stock data without discarding successful responses.
 * @param {ProductsApiClient} api - Typed products API adapter.
 * @param {MobileGetProductsStockRequest} stockParams - Optional stock filters.
 * @returns {Promise<ProductSurfaceResult>} Section data and section-level errors.
 */
export async function loadProductSurface(
  api: ProductsApiClient,
  stockParams: MobileGetProductsStockRequest = {},
): Promise<ProductSurfaceResult> {
  const hasLocation = stockParams.ubicacionId && stockParams.tipoUbicacion;
  const requests = [
    api.list(),
    ...(hasLocation ? [api.stock(stockParams)] : []),
  ] as const;
  const settled = await Promise.allSettled(requests);
  const stockResult = settled[1];

  return {
    data: {
      products: settled[0].status === 'fulfilled' ? settled[0].value : null,
      stock: stockResult?.status === 'fulfilled' ? stockResult.value : null,
    },
    errors: {
      products: toError(settled[0]),
      stock: stockResult ? toError(stockResult) : null,
    },
  };
}

function toError(result: PromiseSettledResult<unknown>): Error | null {
  if (result.status === 'fulfilled') return null;
  return result.reason instanceof Error ? result.reason : new Error('Error de conexion');
}

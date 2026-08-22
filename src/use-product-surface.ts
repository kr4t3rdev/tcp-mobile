import { useCallback, useEffect, useState } from 'react';
import type { MobileGetProductsStockRequest } from '../sdks/mobile-v1/typescript/src';
import type { ProductsApiClient } from './products-api';
import { loadProductSurface, type ProductSurfaceResult } from './product-surface';

export interface ProductSurfaceState extends ProductSurfaceResult {
  loading: boolean;
}

/**
 * @description Coordinates initial and retryable loading for product catalog and stock.
 * @param {ProductsApiClient} api - Typed products API adapter.
 * @param {MobileGetProductsStockRequest} stockParams - Optional stock filters.
 * @returns {ProductSurfaceState & { retry: () => void }} Loading state and retry callback.
 */
export function useProductSurface(
  api: ProductsApiClient,
  stockParams: MobileGetProductsStockRequest = {},
) {
  const [state, setState] = useState<ProductSurfaceState>({
    data: { products: null, stock: null },
    errors: { products: null, stock: null },
    loading: true,
  });
  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true }));
    loadProductSurface(api, stockParams).then((result) => {
      if (active) setState({ ...result, loading: false });
    });
    return () => { active = false; };
  }, [api, retryKey, stockParams]);

  return { ...state, retry };
}

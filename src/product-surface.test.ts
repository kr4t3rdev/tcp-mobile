import { describe, expect, it } from 'vitest';
import type { ProductsApiClient } from './products-api';
import { loadProductSurface } from './product-surface';

function createMockApi(overrides?: Partial<ProductsApiClient>): ProductsApiClient {
  return {
    list: async () => ({ items: [] }),
    getById: async () => ({}),
    stock: async () => ({ items: [] }),
    ...overrides,
  };
}

describe('product surface loading', () => {
  it('loads products and stock in parallel', async () => {
    const api = createMockApi({
      list: async () => ({ items: [{ id: 'p-1', nombre: 'A' }, { id: 'p-2', nombre: 'B' }] }),
      stock: async () => ({ items: [{ id: 'p-1', nombre: 'A', stock: 5 }] }),
    });

    const result = await loadProductSurface(api, { ubicacionId: 'loc-1', tipoUbicacion: 'almacen' });

    expect(result.data.products?.items).toHaveLength(2);
    expect(result.data.stock?.items).toHaveLength(1);
    expect(result.errors.products).toBeNull();
    expect(result.errors.stock).toBeNull();
  });

  it('keeps successful sections when one request fails', async () => {
    const api = createMockApi({
      list: async () => { throw new Error('network'); },
      stock: async () => ({ items: [{ id: 'p-1' }] }),
    });

    const result = await loadProductSurface(api, { ubicacionId: 'loc-1', tipoUbicacion: 'almacen' });

    expect(result.data.products).toBeNull();
    expect(result.data.stock?.items).toHaveLength(1);
    expect(result.errors.products?.message).toBe('network');
  });

  it('skips stock request when ubicacionId is missing', async () => {
    let stockCalled = false;
    const api = createMockApi({
      stock: async () => { stockCalled = true; return { items: [] }; },
    });

    await loadProductSurface(api, {});

    expect(stockCalled).toBe(false);
  });

  it('skips stock request when tipoUbicacion is missing', async () => {
    let stockCalled = false;
    const api = createMockApi({
      stock: async () => { stockCalled = true; return { items: [] }; },
    });

    await loadProductSurface(api, { ubicacionId: 'loc-1' });

    expect(stockCalled).toBe(false);
  });

  it('propagates stock errors as section errors', async () => {
    const api = createMockApi({
      stock: async () => { throw new Error('stock down'); },
    });

    const result = await loadProductSurface(api, { ubicacionId: 'loc-1', tipoUbicacion: 'almacen' });

    expect(result.data.products?.items).toHaveLength(0);
    expect(result.data.stock).toBeNull();
    expect(result.errors.stock?.message).toBe('stock down');
  });
});

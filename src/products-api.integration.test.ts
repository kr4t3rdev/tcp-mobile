import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedProductsApi } from './products-api';
import { createMockFetch, createMockTokenProvider, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('products-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  describe('createGeneratedProductsApi', () => {
    it('creates a working API client', () => {
      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
      );

      expect(api).toBeDefined();
      expect(api.list).toBeInstanceOf(Function);
      expect(api.getById).toBeInstanceOf(Function);
      expect(api.stock).toBeInstanceOf(Function);
    });
  });

  describe('list products', () => {
    it('returns products from the API', async () => {
      mockFetch.setDefaultResponse({
        items: [
          { id: 'p-1', nombre: 'Product A' },
          { id: 'p-2', nombre: 'Product B' },
        ],
      });

      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.list();

      expect(result.items).toHaveLength(2);
      expect(result.items[0].nombre).toBe('Product A');

      const calls = mockFetch.getCalls();
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/mobile/v1/products');
      expect(calls[0].method).toBe('GET');
    });
  });

  describe('getById product', () => {
    it('returns a single product', async () => {
      mockFetch.setDefaultResponse({
        id: 'p-1',
        nombre: 'Product A',
      });

      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.getById('p-1');

      expect(result.id).toBe('p-1');
      expect(result.nombre).toBe('Product A');

      const calls = mockFetch.getCalls();
      expect(calls[0].url).toContain('/api/mobile/v1/products/p-1');
    });
  });

  describe('stock products', () => {
    it('returns stock with query parameters', async () => {
      mockFetch.setDefaultResponse({ items: [] });

      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
      );

      await api.stock({ ubicacionId: 'loc-1', tipoUbicacion: 'almacen', includeZero: 'false' });

      const calls = mockFetch.getCalls();
      expect(calls[0].url).toContain('/api/mobile/v1/products/stock?');
      expect(calls[0].url).toContain('ubicacionId=loc-1');
      expect(calls[0].url).toContain('tipoUbicacion=almacen');
    });
  });

  describe('error handling', () => {
    it('calls onUnauthorized for 401 errors', async () => {
      mockFetch.setDefaultResponse({ error: 'unauthorized' }, 401);
      let unauthorizedCalled = false;

      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
        () => { unauthorizedCalled = true; },
      );

      await expect(api.list()).rejects.toThrow();
      expect(unauthorizedCalled).toBe(true);
    });

    it('does not call onUnauthorized for 500 errors', async () => {
      mockFetch.setDefaultResponse({ error: 'server' }, 500);
      let unauthorizedCalled = false;

      const api = createGeneratedProductsApi(
        'http://localhost:3000',
        () => 'test-token',
        mockFetch as unknown as FetchAPI,
        () => { unauthorizedCalled = true; },
      );

      await expect(api.list()).rejects.toThrow();
      expect(unauthorizedCalled).toBe(false);
    });
  });
});

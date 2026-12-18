import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedProductsApi, isUnauthorizedResponse } from './products-api';

describe('products API adapter', () => {
  it('calls GET /products with bearer token', async () => {
    const requests: Array<{ url: string; authorization: string | null }> = [];
    const fetchApi: FetchAPI = async (input, init) => {
      requests.push({
        url: String(input),
        authorization: new Headers(init?.headers).get('Authorization'),
      });
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedProductsApi('https://example.test/', () => 'token-123', fetchApi);

    await api.list();

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe('https://example.test/api/mobile/v1/products');
    expect(requests[0].authorization).toBe('Bearer token-123');
  });

  it('calls GET /products/{id} with the product identifier', async () => {
    const requests: Array<{ url: string }> = [];
    const fetchApi: FetchAPI = async (input) => {
      requests.push({ url: String(input) });
      return new Response(JSON.stringify({ id: 'p-1', nombre: 'Test' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedProductsApi('https://example.test', () => 'tok', fetchApi);

    const result = await api.getById('p-1');

    expect(requests[0].url).toContain('/products/p-1');
    expect(result.id).toBe('p-1');
  });

  it('calls GET /products/stock with query parameters', async () => {
    const requests: Array<{ url: string }> = [];
    const fetchApi: FetchAPI = async (input) => {
      requests.push({ url: String(input) });
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedProductsApi('https://example.test', () => 'tok', fetchApi);

    await api.stock({ ubicacionId: 'loc-1', tipoUbicacion: 'almacen', includeZero: 'false' });

    expect(requests[0].url).toContain('/products/stock?');
    expect(requests[0].url).toContain('ubicacionId=loc-1');
    expect(requests[0].url).toContain('tipoUbicacion=almacen');
    expect(requests[0].url).toContain('includeZero=false');
  });

  it('omits optional stock parameters when not provided', async () => {
    const requests: Array<{ url: string }> = [];
    const fetchApi: FetchAPI = async (input) => {
      requests.push({ url: String(input) });
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedProductsApi('https://example.test', () => 'tok', fetchApi);

    await api.stock({});

    expect(requests[0].url).toBe('https://example.test/api/mobile/v1/products/stock');
  });

  it.each([401, 403])('only calls onUnauthorized for 401, not %s', async (status) => {
    const onUnauthorized = vi.fn();
    const fetchApi: FetchAPI = async () => new Response('sensitive', { status });
    const api = createGeneratedProductsApi('https://example.test', () => 'tok', fetchApi, onUnauthorized);

    await expect(api.list()).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  });

  it('does not call onUnauthorized for non-auth errors', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi: FetchAPI = async () => new Response('error', { status: 500 });
    const api = createGeneratedProductsApi('https://example.test', () => 'tok', fetchApi, onUnauthorized);

    await expect(api.list()).rejects.toThrow();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('isUnauthorizedResponse', () => {
  it('returns true only for 401 status objects', () => {
    expect(isUnauthorizedResponse({ response: { status: 401 } })).toBe(true);
    expect(isUnauthorizedResponse({ response: { status: 403 } })).toBe(false);
  });

  it('returns false for other statuses and non-objects', () => {
    expect(isUnauthorizedResponse({ response: { status: 500 } })).toBe(false);
    expect(isUnauthorizedResponse(null)).toBe(false);
    expect(isUnauthorizedResponse('error')).toBe(false);
    expect(isUnauthorizedResponse({})).toBe(false);
  });
});

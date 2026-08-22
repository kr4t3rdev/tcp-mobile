import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedSalesApi } from './sales-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('sales-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function makeApi(onUnauthorized?: () => void) {
    return createGeneratedSalesApi(
      'http://localhost:3000',
      () => 'test-token',
      mockFetch as unknown as FetchAPI,
      onUnauthorized,
    );
  }

  it('creates a working API client', () => {
    const api = makeApi();
    expect(api.list).toBeInstanceOf(Function);
    expect(api.get).toBeInstanceOf(Function);
    expect(api.create).toBeInstanceOf(Function);
    expect(api.update).toBeInstanceOf(Function);
    expect(api.cancel).toBeInstanceOf(Function);
  });

  it('lists sales with bearer token', async () => {
    mockFetch.setDefaultResponse({
      items: [
        { ventaId: 's-1', total: 100 },
        { ventaId: 's-2', total: 250 },
      ],
    });

    const result = await makeApi().list();

    expect(result.items).toHaveLength(2);

    const calls = mockFetch.getCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('/api/mobile/v1/sales');
    expect(calls[0].method).toBe('GET');
    expect(calls[0].headers.Authorization).toBe('Bearer test-token');
  });

  it('gets a sale by id', async () => {
    mockFetch.setDefaultResponse({ ventaId: 's-1', total: 100 });

    const result = await makeApi().get('s-1');

    expect(result.ventaId).toBe('s-1');
    expect(mockFetch.getCalls()[0].url).toContain('/api/mobile/v1/sales/s-1');
  });

  it('creates a sale', async () => {
    mockFetch.setDefaultResponse({ ventaId: 's-new' }, 201);

    const result = await makeApi().create({ items: [] } as never);

    expect(result.ventaId).toBe('s-new');
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toContain('/api/mobile/v1/sales/create');
  });

  it('updates a sale', async () => {
    mockFetch.setDefaultResponse({ ventaId: 's-1', actualizado: true });

    const result = await makeApi().update('s-1', {} as never);

    expect(result.ventaId).toBe('s-1');
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toContain('/api/mobile/v1/sales/s-1/update');
  });

  it('cancels a sale', async () => {
    mockFetch.setDefaultResponse({ ventaId: 's-1', cancelado: true });

    const result = await makeApi().cancel('s-1', {} as never);

    expect(result.ventaId).toBe('s-1');
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toContain('/api/mobile/v1/sales/s-1/cancel');
  });

  it('calls onUnauthorized for 401 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'unauthorized' }, 401);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).list()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(true);
  });

  it('does not call onUnauthorized for 500 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'server' }, 500);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).list()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(false);
  });
});

import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedDashboardApi } from './dashboard-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('dashboard-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function makeApi(onUnauthorized?: () => void) {
    return createGeneratedDashboardApi(
      'http://localhost:3000',
      () => 'test-token',
      mockFetch as unknown as FetchAPI,
      onUnauthorized,
    );
  }

  it('fetches stats with query parameters', async () => {
    mockFetch.setDefaultResponse({ total: 500, pendiente: 100, pagado: 350, vencido: 50 });

    const result = await makeApi().getStats({ ubicacionId: 'loc-1', tipoUbicacion: 'almacen' });

    expect(result.total).toBe(500);
    const calls = mockFetch.getCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('/api/mobile/v1/dashboard/stats?');
    expect(calls[0].url).toContain('ubicacionId=loc-1');
    expect(calls[0].url).toContain('tipoUbicacion=almacen');
    expect(calls[0].method).toBe('GET');
    expect(calls[0].headers.Authorization).toBe('Bearer test-token');
  });

  it('fetches stats without optional parameters', async () => {
    mockFetch.setDefaultResponse({ total: 0 });

    await makeApi().getStats();

    const calls = mockFetch.getCalls();
    expect(calls[0].url).toBe('http://localhost:3000/api/mobile/v1/dashboard/stats');
  });

  it('calls onUnauthorized for 401 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'unauthorized' }, 401);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).getStats()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(true);
  });

  it('does not call onUnauthorized for 500 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'server' }, 500);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).getStats()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { createGeneratedDashboardApi } from './dashboard-api';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('dashboard-api', () => {
  it('creates a dashboard API client', () => {
    const api = createGeneratedDashboardApi('http://localhost:3000', () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.getStats).toBe('function');
  });

  it('calls GET /dashboard/stats with bearer token and returns stats', async () => {
    const requests: Array<{ url: string; authorization: string | null }> = [];
    const fetchApi: FetchAPI = async (input, init) => {
      requests.push({
        url: String(input),
        authorization: new Headers(init?.headers).get('Authorization'),
      });
      return new Response(JSON.stringify({ total: 100, pendiente: 20, pagado: 60, vencido: 10 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedDashboardApi('https://example.test/', () => 'token-123', fetchApi);

    const result = await api.getStats();

    expect(requests[0].url).toBe('https://example.test/api/mobile/v1/dashboard/stats');
    expect(requests[0].authorization).toBe('Bearer token-123');
    expect(result.total).toBe(100);
    expect(result.pendiente).toBe(20);
    expect(result.pagado).toBe(60);
    expect(result.vencido).toBe(10);
  });
});

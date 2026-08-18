import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedAccountingLogsApi } from './accounting-logs-api';

describe('generated accounting logs API adapter', () => {
  it('maps entity, limit, and offset filters to the existing logs route', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      requests.push(String(input));
      return new Response(JSON.stringify({
        items: [],
        pagination: { page: 1, limit: 25, total: 0, totalPages: 0 },
      }), { status: 200 });
    });
    const api = createGeneratedAccountingLogsApi('https://example.test', () => 'access-token', fetchApi);

    await expect(api.listLogs({ entidad: 'Venta', limit: 25, offset: '50' })).resolves.toMatchObject({
      items: [],
      pagination: { limit: 25 },
    });
    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/logs?entidad=Venta&limit=25&offset=50',
    ]);
  });

  it('clears the mobile session on unauthorized log responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi = vi.fn<FetchAPI>(async () => new Response('{}', { status: 401 }));
    const api = createGeneratedAccountingLogsApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.listLogs()).rejects.toMatchObject({ response: { status: 401 } });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

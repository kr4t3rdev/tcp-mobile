import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedReceivablesPayablesApi } from './receivables-payables-api';

describe('generated receivables and payables API adapter', () => {
  it('maps payable, receivable, and receivable-metrics reads', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      const url = String(input);
      requests.push(url);
      const body = url.endsWith('/metrics')
        ? { total: 1000, pendiente: 600, pagado: 300, vencido: 100 }
        : url.includes('/accounts-payable')
          ? { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }, metricas: {} }
          : { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const api = createGeneratedReceivablesPayablesApi('https://example.test', () => 'access-token', fetchApi);

    await api.listAccountsPayable({ search: 'proveedor', estado: false, tipo: 'compra', page: 2, limit: 20 });
    await api.listAccountsReceivable({ search: 'cliente', estado: true, clienteId: 'client-1', page: 2, limit: 20 });
    await expect(api.getAccountsReceivableMetrics()).resolves.toEqual({
      total: 1000,
      pendiente: 600,
      pagado: 300,
      vencido: 100,
    });

    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/accounts-payable?search=proveedor&estado=false&tipo=compra&page=2&limit=20',
      'https://example.test/api/mobile/v1/accounting/accounts-receivable?search=cliente&estado=true&clienteId=client-1&page=2&limit=20',
      'https://example.test/api/mobile/v1/accounting/accounts-receivable/metrics',
    ]);
  });

  it('clears the mobile session on unauthorized receivables responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi = vi.fn<FetchAPI>(async () => new Response('{}', { status: 401 }));
    const api = createGeneratedReceivablesPayablesApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.listAccountsPayable()).rejects.toMatchObject({ response: { status: 401 } });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

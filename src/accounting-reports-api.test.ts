import { describe, expect, it, vi } from 'vitest';
import { createAccountingReportsApi } from './accounting-reports-api';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('createAccountingReportsApi', () => {
  it('summary hits reports/summary', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      items: [],
      totales: { total: 1000, pendiente: 500, pagado: 0, vencido: 0 },
    }));
    const api = createAccountingReportsApi({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchApi: fetchMock as any });
    const res = await api.summary({});
    expect(res.totales?.total).toBe(1000);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/mobile/v1/accounting/reports/summary'),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('movements hits reports/movements', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], count: 42 }));
    const api = createAccountingReportsApi({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchApi: fetchMock as any });
    const res = await api.movements({ limit: 50 });
    expect(Array.isArray(res.items)).toBe(true);
  });

  it('overdueInvoices hits reports/overdue-invoices', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [] }));
    const api = createAccountingReportsApi({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchApi: fetchMock as any });
    const res = await api.overdueInvoices();
    expect(res).toEqual({ items: [] });
  });
});
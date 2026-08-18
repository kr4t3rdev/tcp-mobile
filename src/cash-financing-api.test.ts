import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedCashFinancingApi } from './cash-financing-api';

describe('generated cash financing API adapter', () => {
  it('maps existing loan and debt reads with filters and stats', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      const url = String(input);
      requests.push(url);
      const body = url.includes('/cash-loans/stats')
        ? { total: 1, capitalTotal: 1000, saldoPendiente: 700 }
        : url.includes('/cash-debts/stats')
          ? { total: 2, capitalTotal: 900, saldoPendiente: 400 }
          : url.includes('/cash-loans/')
            ? { prestamoId: 'loan-1', clienteId: 'client-1' }
            : url.includes('/cash-loans')
              ? { items: [], pagination: { page: 2, limit: 20, total: 0, totalPages: 0 } }
              : { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
      return new Response(JSON.stringify(body), { status: 200 });
    });
    const api = createGeneratedCashFinancingApi('https://example.test', () => 'access-token', fetchApi);

    await api.listCashLoans({ estado: true, clienteId: 'client-1', moneda: 'USD', page: 2, limit: 20 });
    await api.getCashLoan('loan-1');
    await api.getCashLoansStats();
    await api.listCashDebts({ estado: false, proveedorId: 'supplier-1', moneda: 'USD', page: 2, limit: 20 });
    await api.getCashDebt('debt-1');
    await api.getCashDebtsStats();

    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/cash-loans?estado=true&clienteId=client-1&moneda=USD&page=2&limit=20',
      'https://example.test/api/mobile/v1/accounting/cash-loans/loan-1',
      'https://example.test/api/mobile/v1/accounting/cash-loans/stats',
      'https://example.test/api/mobile/v1/accounting/cash-debts?estado=false&proveedorId=supplier-1&moneda=USD&page=2&limit=20',
      'https://example.test/api/mobile/v1/accounting/cash-debts/debt-1',
      'https://example.test/api/mobile/v1/accounting/cash-debts/stats',
    ]);
  });

  it('maps creation, payments, updates, history, and loan receipts', async () => {
    const requests: Array<{ url: string; method?: string; body?: string }> = [];
    const fetchApi = vi.fn<FetchAPI>(async (input, init) => {
      requests.push({
        url: String(input),
        method: init?.method,
        body: typeof init?.body === 'string' ? init.body : undefined,
      });
      const url = String(input);
      if (url.endsWith('/comprobante')) {
        return new Response(new Uint8Array([37, 80, 68, 70]), {
          status: 200,
          headers: { 'content-type': 'application/pdf' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    const api = createGeneratedCashFinancingApi('https://example.test', () => 'access-token', fetchApi);
    const payment = { monto: 100, cuentaId: 'bank-1', tipoPagoId: 'cash' };

    await api.createCashLoan({ clienteId: 'client-1', montoCapital: 1000, cuentaBancariaId: 'bank-1' });
    await api.registerCashLoanPayment('loan-1', payment);
    await api.updateCashLoan('loan-1', { observaciones: 'Revisado' });
    await api.getCashLoanHistory('loan-1');
    await api.downloadCashLoanReceipt('loan-1');
    await api.createCashDebt({ proveedorId: 'supplier-1', montoCapital: 500, cuentaBancariaId: 'bank-1' });
    await api.registerCashDebtPayment('debt-1', payment);
    await api.updateCashDebt('debt-1', { observaciones: 'Revisado' });

    expect(requests.map(({ url, method }) => `${method ?? 'GET'} ${url}`)).toEqual([
      'POST https://example.test/api/mobile/v1/accounting/cash-loans',
      'POST https://example.test/api/mobile/v1/accounting/cash-loans/loan-1/payments',
      'PUT https://example.test/api/mobile/v1/accounting/cash-loans/loan-1',
      'GET https://example.test/api/mobile/v1/accounting/cash-loans/loan-1/history',
      'GET https://example.test/api/mobile/v1/accounting/cash-loans/loan-1/comprobante',
      'POST https://example.test/api/mobile/v1/accounting/cash-debts',
      'POST https://example.test/api/mobile/v1/accounting/cash-debts/debt-1/payments',
      'PUT https://example.test/api/mobile/v1/accounting/cash-debts/debt-1',
    ]);
    expect(JSON.parse(requests[1].body ?? '{}')).toEqual(payment);
  });

  it('clears the mobile session on unauthorized financing responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi = vi.fn<FetchAPI>(async () => new Response('{}', { status: 403 }));
    const api = createGeneratedCashFinancingApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.listCashLoans()).rejects.toMatchObject({ response: { status: 403 } });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

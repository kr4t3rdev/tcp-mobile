import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedAccountingAdvancesApi } from './accounting-advances-api';

describe('generated accounting advances API adapter', () => {
  it('maps advance reads and available filters to existing routes', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      const url = String(input);
      requests.push(url);
      const body = url.endsWith('/advance-1')
        ? { anticipo: { anticipoId: 'advance-1', moneda: 'USD' } }
        : { anticipos: [] };
      return new Response(JSON.stringify(body), { status: 200 });
    });
    const api = createGeneratedAccountingAdvancesApi('https://example.test', () => 'access-token', fetchApi);

    await api.listAdvances();
    await api.listAvailableAdvances({ contexto: 'compra', clienteId: 'client-1', moneda: 'USD', estado: true });
    await api.getAdvance('advance-1');

    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/advances',
      'https://example.test/api/mobile/v1/accounting/advances/available?contexto=compra&clienteId=client-1&moneda=USD&estado=true',
      'https://example.test/api/mobile/v1/accounting/advances/advance-1',
    ]);
  });

  it('maps advance creation, execution, reversal, update, and deletion', async () => {
    const requests: Array<{ url: string; method?: string }> = [];
    const fetchApi = vi.fn<FetchAPI>(async (input, init) => {
      requests.push({ url: String(input), method: init?.method });
      return new Response(JSON.stringify({ result: {} }), { status: 200 });
    });
    const api = createGeneratedAccountingAdvancesApi('https://example.test', () => 'access-token', fetchApi);

    await api.createAdvance({ tipo: 'cliente', contratoId: 'contract-1', monto: 100, moneda: 'USD' });
    await api.executeAdvance('advance-1', {
      contexto: 'venta', documentoDestinoId: 'sale-1', montoObjetivo: 100,
      monedaObjetivo: 'USD', idempotencyKey: 'idem-1',
    });
    await api.reverseAdvance('advance-1', { documentoDestinoId: 'sale-1', montoReverso: 50 });
    await api.updateAdvance('advance-1', { estado: false });
    await api.deleteAdvance('advance-1');

    expect(requests.map(({ url, method }) => `${method ?? 'GET'} ${url}`)).toEqual([
      'POST https://example.test/api/mobile/v1/accounting/advances',
      'POST https://example.test/api/mobile/v1/accounting/advances/advance-1/ejecutar',
      'POST https://example.test/api/mobile/v1/accounting/advances/advance-1/revertir',
      'PUT https://example.test/api/mobile/v1/accounting/advances/advance-1',
      'DELETE https://example.test/api/mobile/v1/accounting/advances/advance-1',
    ]);
  });

  it('clears the mobile session on unauthorized advance responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi = vi.fn<FetchAPI>(async () => new Response('{}', { status: 401 }));
    const api = createGeneratedAccountingAdvancesApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.listAdvances()).rejects.toMatchObject({ response: { status: 401 } });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

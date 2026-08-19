import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedPaymentTypesApi } from './payment-types-api';

describe('generated payment types API adapter', () => {
  it('maps payment-type reads and available accounts filters', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      const url = String(input);
      requests.push(url);
      const body = url.includes('available-accounts')
        ? { items: [], estadisticas: {} }
        : { items: [] };
      return new Response(JSON.stringify(body), { status: 200 });
    });
    const api = createGeneratedPaymentTypesApi('https://example.test', () => 'access-token', fetchApi);

    await api.listPaymentTypes({ includeInactive: true, requiereCuenta: 'true' });
    await api.listAvailableAccounts({ moneda: 'USD', tipoCuenta: 'banco' });
    await api.getPaymentType('payment-1');

    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/payment-types?includeInactive=true&requiereCuenta=true',
      'https://example.test/api/mobile/v1/accounting/payment-types/available-accounts?moneda=USD&tipoCuenta=banco',
      'https://example.test/api/mobile/v1/accounting/payment-types/payment-1',
    ]);
  });

  it('maps update and delete operations and clears session on unauthorized responses', async () => {
    const onUnauthorized = vi.fn();
    const requests: Array<{ url: string; method?: string }> = [];
    const fetchApi = vi.fn<FetchAPI>(async (input, init) => {
      requests.push({ url: String(input), method: init?.method });
      return new Response('{}', { status: 401 });
    });
    const api = createGeneratedPaymentTypesApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.updatePaymentType('payment-1', { isActive: false })).rejects.toMatchObject({ response: { status: 401 } });
    await expect(api.deletePaymentType('payment-1')).rejects.toMatchObject({ response: { status: 401 } });

    expect(requests.map(({ url, method }) => `${method ?? 'GET'} ${url}`)).toEqual([
      'PUT https://example.test/api/mobile/v1/accounting/payment-types/payment-1',
      'DELETE https://example.test/api/mobile/v1/accounting/payment-types/payment-1',
    ]);
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
  });
});

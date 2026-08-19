import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedExchangeApi } from './exchange-api';

describe('generated exchange API adapter', () => {
  it('maps currency and current-rate reads to the existing accounting routes', async () => {
    const requests: string[] = [];
    const fetchApi = vi.fn<FetchAPI>(async (input) => {
      requests.push(String(input));
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    });
    const api = createGeneratedExchangeApi('https://example.test', () => 'access-token', fetchApi);

    await api.listCurrencies();
    await api.listRates();

    expect(requests).toEqual([
      'https://example.test/api/mobile/v1/accounting/exchange/monedas',
      'https://example.test/api/mobile/v1/accounting/exchange/tasas',
    ]);
  });

  it('clears the mobile session on unauthorized exchange responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchApi = vi.fn<FetchAPI>(async () => new Response('{}', { status: 401 }));
    const api = createGeneratedExchangeApi('https://example.test', () => 'access-token', fetchApi, onUnauthorized);

    await expect(api.listRates()).rejects.toMatchObject({ response: { status: 401 } });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

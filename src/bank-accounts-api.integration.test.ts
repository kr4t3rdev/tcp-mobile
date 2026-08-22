import { describe, expect, it, beforeEach } from 'vitest';
import { createCuentasBancariasApiClient } from './bank-accounts-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('bank-accounts-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createCuentasBancariasApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists bank accounts from real GET /api/mobile/v1/accounting/bank-accounts', async () => {
    mockFetch.setDefaultResponse({
      items: [
        { cuentaId: 'cb-1', nombreBanco: 'BPA', numeroCuenta: '123', tipoCuenta: 'corriente', saldo: 1000 },
        { cuentaId: 'cb-2', nombreBanco: 'Metropolitan', numeroCuenta: '456', tipoCuenta: 'ahorro', saldo: 250 },
      ],
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      cuentaBancariaId: 'cb-1',
      banco: 'BPA',
      numero: '123',
      tipo: 'corriente',
      saldo: 1000,
    });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/accounting/bank-accounts');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });

  it('gets one account from GET /accounting/bank-accounts/{id}', async () => {
    mockFetch.setDefaultResponse({ cuentaId: 'cb-1', nombreBanco: 'BPA' });

    const result = await setup().getById('cb-1');

    expect(result.cuentaBancariaId).toBe('cb-1');
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/mobile/v1/accounting/bank-accounts/cb-1');
  });
});

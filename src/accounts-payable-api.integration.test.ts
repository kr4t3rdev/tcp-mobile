import { describe, expect, it, beforeEach } from 'vitest';
import { createCuentasXPagarApiClient } from './accounts-payable-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('accounts-payable-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createCuentasXPagarApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists payables from real GET /api/mobile/v1/accounting/accounts-payable', async () => {
    mockFetch.setDefaultResponse({
      items: [
        { cuentaPorPagarId: 'cxp-1', numeroFactura: 'F-001', montoDeuda: 800, saldoPendiente: 300 },
      ],
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ cuentaPorPagarId: 'cxp-1' });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/accounting/accounts-payable');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });
});

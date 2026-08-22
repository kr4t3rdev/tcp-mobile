import { describe, expect, it, beforeEach } from 'vitest';
import { createCuentasXCobrarApiClient } from './accounts-receivable-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('accounts-receivable-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createCuentasXCobrarApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists receivables from real GET /api/mobile/v1/accounting/accounts-receivable', async () => {
    mockFetch.setDefaultResponse({
      items: [
        { id: 'cxc-1', montoDeuda: 500, montoPagado: 200, estado: 'PARCIAL', fechaVencimiento: '2026-09-30' },
      ],
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ id: 'cxc-1' });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/accounting/accounts-receivable');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });
});

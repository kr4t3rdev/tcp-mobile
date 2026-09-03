import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedLicensesApi } from './licenses-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('licenses-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createGeneratedLicensesApi(
      'http://localhost:3000',
      () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists licenses from real GET /api/mobile/v1/admin/licenses', async () => {
    mockFetch.setDefaultResponse({
      licencias: [
        {
          tenantLicenseId: 'l-1',
          tenantId: 't-1',
          planId: 'p-1',
          activa: true,
          inicio: '2026-01-01',
          expiracion: '2026-12-31',
          maxUsuarios: 10,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({
      licenciaId: 'l-1',
      tenantId: 't-1',
      planId: 'p-1',
      estado: 'ACTIVA',
      fechaInicio: '2026-01-01T00:00:00.000Z',
      fechaFin: '2026-12-31T00:00:00.000Z',
      usuariosMax: 10,
    });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/admin/licenses');
    expect(call.method).toBe('GET');
  });
});

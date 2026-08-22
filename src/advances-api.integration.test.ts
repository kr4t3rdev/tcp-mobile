import { describe, expect, it, beforeEach } from 'vitest';
import { createAnticiposApiClient } from './advances-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('advances-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createAnticiposApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists advances from real GET /api/mobile/v1/accounting/advances', async () => {
    mockFetch.setDefaultResponse({
      anticipos: [
        { anticipoId: 'a-1', tipo: 'PAGO', montoOriginal: 1000, saldoDisponible: 400, estado: 'RESERVADO' },
        { anticipoId: 'a-2', tipo: 'COBRO', montoOriginal: 2000, saldoDisponible: 2000, estado: 'RESERVADO' },
      ],
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(result.items[0]).toMatchObject({ anticipoId: 'a-1', monto: 1000 });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/accounting/advances');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });

  it('gets one advance from GET /accounting/advances/{id}', async () => {
    mockFetch.setDefaultResponse({ anticipo: { anticipoId: 'a-1', montoOriginal: 1000 } });

    const result = await setup().getById('a-1');

    expect(result.anticipoId).toBe('a-1');
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/mobile/v1/accounting/advances/a-1');
  });

  it('creates an advance via POST /accounting/advances', async () => {
    mockFetch.setDefaultResponse({ anticipo: { anticipoId: 'a-new' } }, 201);

    const result = await setup().create({ clienteId: 'c-1', monto: 500 });

    expect(result.anticipoId).toBe('a-new');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/accounting/advances');
  });
});

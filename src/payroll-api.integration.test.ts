import { describe, expect, it, beforeEach } from 'vitest';
import { createNominaApiClient } from './payroll-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('payroll-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createNominaApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
      undefined,
    );
  }

  it('lists payroll from real GET /api/empleados/nomina returning a bare array', async () => {
    mockFetch.setDefaultResponse([
      { nominaId: 'n-1', periodo: '2026-08', neto: 1500 },
    ]);

    const result = await setup().list({ periodo: '2026-08' });

    expect(result.items).toHaveLength(1);
    const call = mockFetch.getCalls()[0];
    expect(call.url).toContain('/api/empleados/nomina?');
    expect(call.url).toContain('periodo=2026-08');
    expect(call.method).toBe('GET');
  });

  it('generates payroll via POST /api/empleados/nomina (calculate handler)', async () => {
    mockFetch.setDefaultResponse({
      payrolls: [
        { pagoSalarioId: 'n-new', periodo: '2026-09', netoPagar: 1500 },
      ],
      message: 'Nómina procesada',
    }, 201);

    const result = await setup().generate({ periodo: '2026-09' });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].nominaId).toBe('n-new');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.url).toBe('http://localhost:3000/api/empleados/nomina');
    expect(call.body).toEqual({ periodo: '2026-09', includeVacationAccrual: true });
  });

  it('lists payroll maps prisma record fields to mobile model', async () => {
    mockFetch.setDefaultResponse([
      {
        pagoSalarioId: 'n-1',
        empleadoId: 'e-1',
        periodo: '2026-08',
        salarioBase: 1000,
        bonificaciones: 100,
        deducciones: 50,
        netoPagar: 1050,
      },
    ]);

    const result = await setup().list({ periodo: '2026-08' });

    expect(result.items[0]).toMatchObject({
      nominaId: 'n-1',
      empleadoId: 'e-1',
      periodo: '2026-08',
      salarioBase: 1000,
      bonificaciones: 100,
      deducciones: 50,
      neto: 1050,
    });
  });

  it('gets one record via GET /api/empleados/nomina/{id}', async () => {
    mockFetch.setDefaultResponse({ pagoSalarioId: 'n-1' });

    const result = await setup().getById('n-1');

    expect(result.nominaId).toBe('n-1');
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/empleados/nomina/n-1');
  });

  it('updates a record via PUT /api/empleados/nomina/{id}', async () => {
    mockFetch.setDefaultResponse({ pagoSalarioId: 'n-1', bonificaciones: 200 });

    const result = await setup().update('n-1', { bonificaciones: 200 });

    expect(result.bonificaciones).toBe(200);
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('PUT');
    expect(call.url).toBe('http://localhost:3000/api/empleados/nomina/n-1');
  });

  it('removes a record via DELETE /api/empleados/nomina/{id}', async () => {
    mockFetch.setDefaultResponse({ message: 'ok' });

    await setup().remove('n-1');

    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('DELETE');
    expect(call.url).toBe('http://localhost:3000/api/empleados/nomina/n-1');
  });
});

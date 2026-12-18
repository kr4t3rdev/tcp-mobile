import { describe, expect, it, beforeEach, vi } from 'vitest';
import { createVacacionesApiClient } from './vacations-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('vacations-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup(onUnauthorized?: () => void) {
    return createVacacionesApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
      onUnauthorized,
    );
  }

  it('lists vacations from real GET /api/empleados/vacaciones returning a bare array', async () => {
    mockFetch.setDefaultResponse([
      { vacationId: 'v-1', employeeId: 'e-1', status: 'pending' },
    ]);

    const result = await setup().list();

    expect(result.items).toHaveLength(1);
    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/empleados/vacaciones');
    expect(call.method).toBe('GET');
  });

  it('creates a request via POST with backend field names', async () => {
    mockFetch.setDefaultResponse({ vacationId: 'v-new' }, 201);

    const result = await setup().create({ empleadoId: 'e-1', fechaInicio: '2026-09-01', fechaFin: '2026-09-10', motivo: 'Descanso' });

    expect(result.vacacionId).toBe('v-new');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.url).toBe('http://localhost:3000/api/empleados/vacaciones');
    expect(call.body).toEqual({
      employeeId: 'e-1',
      startDate: '2026-09-01',
      endDate: '2026-09-10',
      reason: 'Descanso',
    });
  });

  it('approves via PUT /api/empleados/vacaciones/{id} with status approved', async () => {
    mockFetch.setDefaultResponse({ vacationId: 'v-1', status: 'approved' });

    const result = await setup().approve('v-1');

    expect(result.estado).toBe('APROBADA');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('PUT');
    expect(call.url).toBe('http://localhost:3000/api/empleados/vacaciones/v-1');
    expect(call.body).toEqual({ status: 'approved' });
  });

  it('rejects via PUT /api/empleados/vacaciones/{id} with status rejected', async () => {
    mockFetch.setDefaultResponse({ vacationId: 'v-1', status: 'rejected' });

    const result = await setup().reject('v-1', { motivo: 'Personal' });

    expect(result.estado).toBe('RECHAZADA');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('PUT');
    // Backend updateVacationSchema only accepts {status, approvedBy}; no reason field exists.
    expect(call.body).toEqual({ status: 'rejected' });
  });

  it('removes via DELETE /api/empleados/vacaciones/{id}', async () => {
    mockFetch.setDefaultResponse({ message: 'ok' });

    await setup().remove('v-1');

    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('DELETE');
    expect(call.url).toBe('http://localhost:3000/api/empleados/vacaciones/v-1');
  });

  it('does not call onUnauthorized on 403 responses', async () => {
    const onUnauthorized = vi.fn();
    mockFetch.setDefaultResponse({ error: 'Prohibido' }, 403);

    await expect(setup(onUnauthorized).list()).rejects.toThrow();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

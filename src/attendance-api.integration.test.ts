import { describe, expect, it, beforeEach } from 'vitest';
import { createAsistenciaApiClient } from './attendance-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('attendance-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createAsistenciaApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
      undefined,
    );
  }

  it('lists attendance from real GET /api/empleados/asistencia returning a bare array', async () => {
    mockFetch.setDefaultResponse([
      { attendanceId: 'a-1', employeeId: 'e-1', date: '2026-08-21' },
      { attendanceId: 'a-2', employeeId: 'e-2', date: '2026-08-21' },
    ]);

    const result = await setup().list();

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/empleados/asistencia');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });

  it('passes query filters to the list endpoint', async () => {
    mockFetch.setDefaultResponse([]);

    await setup().list({ empleadoId: 'e-1' });

    const call = mockFetch.getCalls()[0];
    expect(call.url).toContain('/api/empleados/asistencia?');
    expect(call.url).toContain('employeeId=e-1');
  });

  it('registers check-in via POST /api/empleados/asistencia with action checkin', async () => {
    mockFetch.setDefaultResponse({ attendanceId: 'a-new', checkIn: true }, 201);

    const result = await setup().registerEntrada({ empleadoId: 'e-1' });

    expect(result.asistenciaId).toBe('a-new');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.url).toBe('http://localhost:3000/api/empleados/asistencia');
    expect(call.body).toEqual({ employeeId: 'e-1', action: 'checkin' });
  });

  it('registers check-out via POST /api/empleados/asistencia with action checkout (by employeeId per backend contract)', async () => {
    mockFetch.setDefaultResponse({ attendanceId: 'a-1', checkOut: true }, 200);

    const result = await setup().registerSalida('e-1');

    expect(result.asistenciaId).toBe('a-1');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.body).toEqual({ employeeId: 'e-1', action: 'checkout' });
  });

  it('gets one record via GET /api/empleados/asistencia/{id}', async () => {
    mockFetch.setDefaultResponse({ attendanceId: 'a-1' });

    const result = await setup().getById('a-1');

    expect(result.asistenciaId).toBe('a-1');
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/empleados/asistencia/a-1');
  });

  it('calls onUnauthorized on 401 responses', async () => {
    const onUnauthorized = vi.fn();
    mockFetch.setDefaultResponse({ error: 'No autorizado' }, 401);
    const api = createAsistenciaApiClient(
      'http://localhost:3000',
      async () => 'tok',
      mockFetch as unknown as FetchAPI,
      onUnauthorized,
    );

    await expect(api.list()).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

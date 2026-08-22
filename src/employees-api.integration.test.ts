import { describe, expect, it, beforeEach, vi } from 'vitest';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createEmpleadosApiClient } from './employees-api';

describe('employees-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createEmpleadosApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
      undefined,
    );
  }

  it('lists employees from real GET /api/empleados returning a bare array', async () => {
    mockFetch.setDefaultResponse([
      { empleadoId: 'e-1', nombre: 'Ana', apellido: 'Pérez', estado: 'ACTIVO' },
      { empleadoId: 'e-2', nombre: 'Luis', apellido: 'Díaz', estado: 'ACTIVO' },
    ]);

    const result = await setup().list();

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/empleados');
    expect(mockFetch.getCalls()[0].method).toBe('GET');
    expect(mockFetch.getCalls()[0].headers.Authorization).toBe('Bearer test-token');
  });

  it('gets an employee from GET /api/empleados/{id}', async () => {
    mockFetch.setDefaultResponse({ empleadoId: 'e-1', nombre: 'Ana', apellido: 'Pérez' });

    const result = await setup().getById('e-1');

    expect(result.empleadoId).toBe('e-1');
    expect(mockFetch.getCalls()[0].url).toBe('http://localhost:3000/api/empleados/e-1');
  });

  it('creates an employee via POST /api/empleados', async () => {
    mockFetch.setDefaultResponse({ empleadoId: 'e-new', nombre: 'Nueva' }, 201);

    const result = await setup().create({ nombre: 'Nueva', apellido: 'Gómez', cargo: 'Vendedor', salario: 1000 });

    expect(result.empleadoId).toBe('e-new');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('POST');
    expect(call.url).toBe('http://localhost:3000/api/empleados');
    expect(call.body).toEqual({ nombre: 'Nueva', apellido: 'Gómez', cargo: 'Vendedor', salario: 1000 });
  });

  it('updates an employee via PUT /api/empleados/{id}', async () => {
    mockFetch.setDefaultResponse({ empleadoId: 'e-1', salario: 2000 });

    const result = await setup().update('e-1', { salario: 2000, estado: 'ACTIVO' });

    expect(result.salario).toBe(2000);
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('PUT');
    expect(call.url).toBe('http://localhost:3000/api/empleados/e-1');
  });

  it('removes an employee via DELETE /api/empleados/{id}', async () => {
    mockFetch.setDefaultResponse({ message: 'ok' });

    await setup().remove('e-1');

    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('DELETE');
    expect(call.url).toBe('http://localhost:3000/api/empleados/e-1');
  });

  it('throws HttpClientError with backend error message on failure', async () => {
    mockFetch.setDefaultResponse({ error: 'Error al obtener empleados' }, 500);

    await expect(setup().list()).rejects.toMatchObject({
      name: 'HttpClientError',
      status: 500,
      message: 'Error al obtener empleados',
    });
  });

  it('calls onUnauthorized on 401 responses', async () => {
    const onUnauthorized = vi.fn();
    mockFetch.setDefaultResponse({ error: 'No autorizado' }, 401);

    await expect(
      createEmpleadosApiClient(
        'http://localhost:3000',
        async () => 'tok',
        mockFetch as unknown as FetchAPI,
        onUnauthorized,
      ).list(),
    ).rejects.toThrow();
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});

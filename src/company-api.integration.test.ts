import { describe, expect, it, beforeEach } from 'vitest';
import { createCompanyApiClient } from './company-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('company-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createCompanyApiClient(
      'http://localhost:3000',
      async () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('gets company from real GET /api/mi-empresa', async () => {
    mockFetch.setDefaultResponse({
      nombre: 'Mi Comercio',
      razonSocial: 'Mi Comercio SRL',
      direccion: 'Calle 1',
    });

    const result = await setup().get();

    expect(result.nombre).toBe('Mi Comercio');
    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mi-empresa');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });

  it('updates company via PUT /api/mi-empresa', async () => {
    mockFetch.setDefaultResponse({ nombre: 'Nuevo Nombre' });

    const result = await setup().update({ nombre: 'Nuevo Nombre' });

    expect(result.nombre).toBe('Nuevo Nombre');
    const call = mockFetch.getCalls()[0];
    expect(call.method).toBe('PUT');
    expect(call.url).toBe('http://localhost:3000/api/mi-empresa');
    expect(call.body).toEqual({ nombre: 'Nuevo Nombre' });
  });

  it('throws HttpClientError with backend message on failure', async () => {
    mockFetch.setDefaultResponse({ error: 'Error al cargar Mi Empresa' }, 500);

    await expect(setup().get()).rejects.toMatchObject({
      name: 'HttpClientError',
      status: 500,
      message: 'Error al cargar Mi Empresa',
    });
  });
});

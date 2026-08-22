import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedProvidersApi, providersApiClient } from './providers-api';
import { createMockFetch, createMockTokenProvider, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('providers-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function makeApi(onUnauthorized?: () => void) {
    return createGeneratedProvidersApi(
      'http://localhost:3000',
      createMockTokenProvider(),
      onUnauthorized,
      undefined,
      mockFetch as unknown as FetchAPI,
    );
  }

  it('creates a working API client', () => {
    const api = makeApi();
    expect(api.list).toBeInstanceOf(Function);
    expect(api.getById).toBeInstanceOf(Function);
    expect(api.create).toBeInstanceOf(Function);
    expect(api.update).toBeInstanceOf(Function);
    expect(api.remove).toBeInstanceOf(Function);
  });

  it('lists providers with bearer token', async () => {
    mockFetch.setDefaultResponse({
      items: [
        { proveedorId: 'pr-1', nombre: 'Proveedor A' },
        { proveedorId: 'pr-2', nombre: 'Proveedor B' },
      ],
    });

    const result = await makeApi().list();

    expect(result.items).toHaveLength(2);
    expect(result.items[0].nombre).toBe('Proveedor A');

    const calls = mockFetch.getCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('/api/mobile/v1/providers');
    expect(calls[0].method).toBe('GET');
    expect(calls[0].headers.Authorization).toBe('Bearer test-token');
  });

  it('gets a provider by id', async () => {
    mockFetch.setDefaultResponse({ vendorId: 'pr-1', nombre: 'Proveedor A' });

    const result = await makeApi().getById({ id: 'pr-1' });

    expect(result.vendorId).toBe('pr-1');
    expect(mockFetch.getCalls()[0].url).toContain('/api/mobile/v1/providers/pr-1');
  });

  it('creates a provider', async () => {
    mockFetch.setDefaultResponse({ vendorId: 'pr-new', nombre: 'Nuevo' }, 201);

    const result = await makeApi().create({ nombre: 'Nuevo' });

    expect(result.vendorId).toBe('pr-new');
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('POST');
    expect(calls[0].body).toEqual({ nombre: 'Nuevo' });
  });

  it('updates a provider', async () => {
    mockFetch.setDefaultResponse({ vendorId: 'pr-1', nombre: 'Actualizado' });

    const result = await makeApi().update('pr-1', { nombre: 'Actualizado' });

    expect(result.nombre).toBe('Actualizado');
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('PUT');
    expect(calls[0].url).toContain('/api/mobile/v1/providers/pr-1');
  });

  it('removes a provider', async () => {
    mockFetch.setDefaultResponse({ id: 'pr-1', eliminado: true });

    const result = await makeApi().remove('pr-1');

    expect(result.eliminado).toBe(true);
    const calls = mockFetch.getCalls();
    expect(calls[0].method).toBe('DELETE');
    expect(calls[0].url).toContain('/api/mobile/v1/providers/pr-1');
  });

  it('calls onUnauthorized for 401 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'unauthorized' }, 401);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).list()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(true);
  });

  it('does not call onUnauthorized for 500 errors', async () => {
    mockFetch.setDefaultResponse({ error: 'server' }, 500);
    let unauthorizedCalled = false;

    await expect(makeApi(() => { unauthorizedCalled = true; }).list()).rejects.toThrow();
    expect(unauthorizedCalled).toBe(false);
  });
});

describe('providersApiClient wrapper', () => {
  it('normalizes list response with total', async () => {
    const wrapped = providersApiClient({
      list: async () => ({ items: [{ vendorId: 'pr-1', nombre: 'A' }] }),
      getById: async () => ({ vendorId: 'pr-1', nombre: 'A' }),
      create: async () => ({ vendorId: 'pr-new', nombre: 'New' }),
      update: async () => ({ vendorId: 'pr-1', nombre: 'Updated' }),
      remove: async () => ({ id: 'pr-1', eliminado: true }),
    });

    const result = await wrapped.list() as unknown as { items: unknown[]; total: number };
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });
});

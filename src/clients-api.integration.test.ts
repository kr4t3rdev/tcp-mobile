import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedClientsApi, clientsApiClient } from './clients-api';
import { createMockFetch, createMockTokenProvider, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('clients-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  describe('createGeneratedClientsApi', () => {
    it('creates a working API client', () => {
      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      expect(api).toBeDefined();
      expect(api.list).toBeInstanceOf(Function);
      expect(api.getById).toBeInstanceOf(Function);
      expect(api.create).toBeInstanceOf(Function);
      expect(api.update).toBeInstanceOf(Function);
      expect(api.remove).toBeInstanceOf(Function);
    });
  });

  describe('list clients', () => {
    it('returns clients from the API', async () => {
      mockFetch.setDefaultResponse({
        items: [
          { clienteId: 'c-1', nombre: 'Cliente A' },
          { clienteId: 'c-2', nombre: 'Cliente B' },
        ],
      });

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.list();

      expect(result.items).toHaveLength(2);
      expect(result.items[0].nombre).toBe('Cliente A');

      const calls = mockFetch.getCalls();
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toContain('/api/mobile/v1/clients');
      expect(calls[0].method).toBe('GET');
    });

    it('handles empty response', async () => {
      mockFetch.setDefaultResponse({ items: [] });

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.list();

      expect(result.items).toHaveLength(0);
    });
  });

  describe('getById client', () => {
    it('returns a single client', async () => {
      mockFetch.setDefaultResponse({
        clienteId: 'c-1',
        nombre: 'Cliente A',
      });

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.getById({ id: 'c-1' });

      expect(result.clienteId).toBe('c-1');
      expect(result.nombre).toBe('Cliente A');

      const calls = mockFetch.getCalls();
      expect(calls[0].url).toContain('/api/mobile/v1/clients/c-1');
    });
  });

  describe('create client', () => {
    it('creates a new client', async () => {
      mockFetch.setDefaultResponse({
        clienteId: 'c-new',
        nombre: 'New Client',
      }, 201);

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.create({ nombre: 'New Client' });

      expect(result.clienteId).toBe('c-new');
      expect(result.nombre).toBe('New Client');

      const calls = mockFetch.getCalls();
      expect(calls[0].method).toBe('POST');
      expect(calls[0].body).toEqual({ nombre: 'New Client' });
    });
  });

  describe('update client', () => {
    it('updates an existing client', async () => {
      mockFetch.setDefaultResponse({
        clienteId: 'c-1',
        nombre: 'Updated Client',
      });

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.update('c-1', { nombre: 'Updated Client' });

      expect(result.nombre).toBe('Updated Client');

      const calls = mockFetch.getCalls();
      expect(calls[0].url).toContain('/api/mobile/v1/clients/c-1');
      expect(calls[0].method).toBe('PUT');
    });
  });

  describe('remove client', () => {
    it('deletes a client', async () => {
      mockFetch.setDefaultResponse({ id: 'c-1', eliminado: true });

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      const result = await api.remove('c-1');

      expect(result.id).toBe('c-1');
      expect(result.eliminado).toBe(true);

      const calls = mockFetch.getCalls();
      expect(calls[0].url).toContain('/api/mobile/v1/clients/c-1');
      expect(calls[0].method).toBe('DELETE');
    });
  });

  describe('error handling', () => {
    it('propagates errors from SDK', async () => {
      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        undefined,
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      mockFetch.setDefaultResponse({ error: 'Server Error' }, 500);
      await expect(api.list()).rejects.toThrow();
    });

    it('calls onUnauthorized for 401 errors', async () => {
      mockFetch.setDefaultResponse({ error: 'unauthorized' }, 401);
      let unauthorizedCalled = false;

      const api = createGeneratedClientsApi(
        'http://localhost:3000',
        createMockTokenProvider(),
        () => { unauthorizedCalled = true; },
        undefined,
        mockFetch as unknown as FetchAPI,
      );

      await expect(api.list()).rejects.toThrow();
      expect(unauthorizedCalled).toBe(true);
    });
  });

  describe('clientsApiClient wrapper', () => {
    it('normalizes list response', async () => {
      const mockApi = {
        list: async () => ({
          items: [
            { clienteId: 'c-1', nombre: 'A' },
            { clienteId: 'c-2', nombre: 'B' },
          ],
        }),
        getById: async () => ({ clienteId: 'c-1', nombre: 'A' }),
        create: async () => ({ clienteId: 'c-new', nombre: 'New' }),
        update: async () => ({ clienteId: 'c-1', nombre: 'Updated' }),
        remove: async () => ({ id: 'c-1', eliminado: true }),
      };

      const wrapped = clientsApiClient(mockApi);
      const result = await wrapped.list();

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });
});

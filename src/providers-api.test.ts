import { describe, expect, it, vi } from 'vitest';
import type { Proveedor } from '../sdks/mobile-v1/typescript/src/models/Proveedor';
import type { ProveedorListResponse } from '../sdks/mobile-v1/typescript/src/models/ProveedorListResponse';
import type { ProveedorDeleteResponse } from '../sdks/mobile-v1/typescript/src/models/ProveedorDeleteResponse';
import type { ProvidersApiClient, ProvidersListResult } from './providers-api';
import { isUnauthorizedResponse, providersApiClient } from './providers-api';

function createMockApi(): ProvidersApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('providersApiClient', () => {
  it('wraps list response into ProvidersListResult', async () => {
    const api = createMockApi();
    const items: Proveedor[] = [
      { vendorId: 'v-1', nombre: 'Proveedor A' },
      { vendorId: 'v-2', nombre: 'Proveedor B' },
    ];
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items } as ProveedorListResponse);

    const result = await providersApiClient(api).list();

    expect(result).toEqual({ items, total: 2 });
  });

  it('wraps empty list response', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] } as ProveedorListResponse);

    const result = await providersApiClient(api).list();

    expect(result).toEqual({ items: [], total: 0 });
  });

  it('delegates getById to SDK', async () => {
    const api = createMockApi();
    const provider: Proveedor = { vendorId: 'v-1', nombre: 'Test' };
    (api.getById as ReturnType<typeof vi.fn>).mockResolvedValue(provider as Proveedor);

    const result = await providersApiClient(api).getById({ id: 'v-1' });

    expect(result).toEqual(provider);
    expect(api.getById).toHaveBeenCalledWith({ id: 'v-1' });
  });

  it('delegates create to SDK', async () => {
    const api = createMockApi();
    const created: Proveedor = { vendorId: 'v-new', nombre: 'New' };
    (api.create as ReturnType<typeof vi.fn>).mockResolvedValue(created as Proveedor);

    const result = await providersApiClient(api).create({ nombre: 'New' });

    expect(result).toEqual(created);
    expect(api.create).toHaveBeenCalledWith({ nombre: 'New' });
  });

  it('delegates update to SDK', async () => {
    const api = createMockApi();
    const updated: Proveedor = { vendorId: 'v-1', nombre: 'Updated' };
    (api.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated as Proveedor);

    const result = await providersApiClient(api).update('v-1', { nombre: 'Updated' });

    expect(result).toEqual(updated);
    expect(api.update).toHaveBeenCalledWith('v-1', { nombre: 'Updated' });
  });

  it('delegates remove to SDK', async () => {
    const api = createMockApi();
    const deleted: ProveedorDeleteResponse = { id: 'v-1', eliminado: true };
    (api.remove as ReturnType<typeof vi.fn>).mockResolvedValue(deleted);

    const result = await providersApiClient(api).remove('v-1');

    expect(result).toEqual(deleted);
    expect(api.remove).toHaveBeenCalledWith('v-1');
  });

  it('propagates errors from SDK', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    await expect(providersApiClient(api).list()).rejects.toThrow('network');
  });
});

describe('isUnauthorizedResponse', () => {
  it('returns true for 401 error', () => {
    const error = { response: { status: 401 } };
    expect(isUnauthorizedResponse(error)).toBe(true);
  });

  it('returns false for 403 error', () => {
    const error = { response: { status: 403 } };
    expect(isUnauthorizedResponse(error)).toBe(false);
  });

  it('returns false for other errors', () => {
    const error = { response: { status: 500 } };
    expect(isUnauthorizedResponse(error)).toBe(false);
  });

  it('returns false for non-object values', () => {
    expect(isUnauthorizedResponse('string')).toBe(false);
    expect(isUnauthorizedResponse(null)).toBe(false);
  });
});

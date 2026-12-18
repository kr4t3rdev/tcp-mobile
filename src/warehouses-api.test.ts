import { describe, expect, it, vi } from 'vitest';
import type { Almacen } from '../sdks/mobile-v1/typescript/src/models/Almacen';
import type { AlmacenListResponse } from '../sdks/mobile-v1/typescript/src/models/AlmacenListResponse';
import type { AlmacenDeleteResponse } from '../sdks/mobile-v1/typescript/src/models/AlmacenDeleteResponse';
import type { WarehousesApiClient, WarehousesListResult } from './warehouses-api';
import { isUnauthorizedResponse, warehousesApiClient } from './warehouses-api';

function createMockApi(): WarehousesApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('warehousesApiClient', () => {
  it('wraps list response into WarehousesListResult', async () => {
    const api = createMockApi();
    const items: Almacen[] = [
      { almacenId: 'a-1', nombre: 'Almacen A' },
      { almacenId: 'a-2', nombre: 'Almacen B' },
    ];
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items } as AlmacenListResponse);

    const result = await warehousesApiClient(api).list();

    expect(result).toEqual({ items, total: 2 });
  });

  it('wraps empty list response', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] } as AlmacenListResponse);

    const result = await warehousesApiClient(api).list();

    expect(result).toEqual({ items: [], total: 0 });
  });

  it('delegates getById to SDK', async () => {
    const api = createMockApi();
    const warehouse: Almacen = { almacenId: 'a-1', nombre: 'Test' };
    (api.getById as ReturnType<typeof vi.fn>).mockResolvedValue(warehouse as Almacen);

    const result = await warehousesApiClient(api).getById({ id: 'a-1' });

    expect(result).toEqual(warehouse);
    expect(api.getById).toHaveBeenCalledWith({ id: 'a-1' });
  });

  it('delegates create to SDK', async () => {
    const api = createMockApi();
    const created: Almacen = { almacenId: 'a-new', nombre: 'New' };
    (api.create as ReturnType<typeof vi.fn>).mockResolvedValue(created as Almacen);

    const result = await warehousesApiClient(api).create({ nombre: 'New' });

    expect(result).toEqual(created);
    expect(api.create).toHaveBeenCalledWith({ nombre: 'New' });
  });

  it('delegates update to SDK', async () => {
    const api = createMockApi();
    const updated: Almacen = { almacenId: 'a-1', nombre: 'Updated' };
    (api.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated as Almacen);

    const result = await warehousesApiClient(api).update('a-1', { nombre: 'Updated' });

    expect(result).toEqual(updated);
    expect(api.update).toHaveBeenCalledWith('a-1', { nombre: 'Updated' });
  });

  it('delegates remove to SDK', async () => {
    const api = createMockApi();
    const deleted: AlmacenDeleteResponse = { id: 'a-1', eliminado: true };
    (api.remove as ReturnType<typeof vi.fn>).mockResolvedValue(deleted);

    const result = await warehousesApiClient(api).remove('a-1');

    expect(result).toEqual(deleted);
    expect(api.remove).toHaveBeenCalledWith('a-1');
  });

  it('propagates errors from SDK', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    await expect(warehousesApiClient(api).list()).rejects.toThrow('network');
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

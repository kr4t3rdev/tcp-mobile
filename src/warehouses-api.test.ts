import { describe, expect, it, vi } from 'vitest';
import type { Warehouse } from '../sdks/mobile-v1/typescript/src/models/Warehouse';
import type { GetWarehousesResponse } from '../sdks/mobile-v1/typescript/src/models/GetWarehousesResponse';
import type { GetWarehousesByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetWarehousesByIdResponse';
import type { PostWarehousesCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostWarehousesCreateResponse';
import type { PutWarehousesByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutWarehousesByIdUpdateResponse';
import type { DeleteWarehousesByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteWarehousesByIdResponse';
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
    const items: Warehouse[] = [
      { almacenId: 'a-1', nombre: 'Almacen A' },
      { almacenId: 'a-2', nombre: 'Almacen B' },
    ];
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items } as GetWarehousesResponse);

    const result = await warehousesApiClient(api).list();

    expect(result).toEqual({ items, total: 2 });
  });

  it('wraps empty list response', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] } as GetWarehousesResponse);

    const result = await warehousesApiClient(api).list();

    expect(result).toEqual({ items: [], total: 0 });
  });

  it('delegates getById to SDK', async () => {
    const api = createMockApi();
    const warehouse: Warehouse = { almacenId: 'a-1', nombre: 'Test' };
    (api.getById as ReturnType<typeof vi.fn>).mockResolvedValue(warehouse as GetWarehousesByIdResponse);

    const result = await warehousesApiClient(api).getById({ id: 'a-1' });

    expect(result).toEqual(warehouse);
    expect(api.getById).toHaveBeenCalledWith({ id: 'a-1' });
  });

  it('delegates create to SDK', async () => {
    const api = createMockApi();
    const created: Warehouse = { almacenId: 'a-new', nombre: 'New' };
    (api.create as ReturnType<typeof vi.fn>).mockResolvedValue(created as PostWarehousesCreateResponse);

    const result = await warehousesApiClient(api).create({ nombre: 'New' });

    expect(result).toEqual(created);
    expect(api.create).toHaveBeenCalledWith({ nombre: 'New' });
  });

  it('delegates update to SDK', async () => {
    const api = createMockApi();
    const updated: Warehouse = { almacenId: 'a-1', nombre: 'Updated' };
    (api.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated as PutWarehousesByIdUpdateResponse);

    const result = await warehousesApiClient(api).update('a-1', { nombre: 'Updated' });

    expect(result).toEqual(updated);
    expect(api.update).toHaveBeenCalledWith('a-1', { nombre: 'Updated' });
  });

  it('delegates remove to SDK', async () => {
    const api = createMockApi();
    const deleted: DeleteWarehousesByIdResponse = { id: 'a-1', eliminado: true };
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

  it('returns true for 403 error', () => {
    const error = { response: { status: 403 } };
    expect(isUnauthorizedResponse(error)).toBe(true);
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

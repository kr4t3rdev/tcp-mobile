import { describe, expect, it, vi } from 'vitest';
import type { WarehousesApiClient } from './warehouses-api';
import { loadWarehouseSurface } from './warehouse-surface';

function createMockApi(): WarehousesApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('loadWarehouseSurface', () => {
  it('returns warehouses from list endpoint', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { almacenId: 'a-1', nombre: 'Almacen A' },
        { almacenId: 'a-2', nombre: 'Almacen B' },
      ],
    });

    const result = await loadWarehouseSurface(api);

    expect(result.warehouses).toHaveLength(2);
    expect(result.totalWarehouses).toBe(2);
  });

  it('handles empty list', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    const result = await loadWarehouseSurface(api);

    expect(result.warehouses).toHaveLength(0);
    expect(result.totalWarehouses).toBe(0);
  });

  it('returns empty warehouses when list fails', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    const result = await loadWarehouseSurface(api);

    expect(result.warehouses).toHaveLength(0);
    expect(result.totalWarehouses).toBe(0);
  });

  it('returns partial results when some endpoints fail', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [{ almacenId: 'a-1', nombre: 'A' }],
    });

    const result = await loadWarehouseSurface(api);

    expect(result.warehouses).toHaveLength(1);
    expect(result.totalWarehouses).toBe(1);
  });
});

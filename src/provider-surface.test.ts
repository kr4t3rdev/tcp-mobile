import { describe, expect, it, vi } from 'vitest';
import type { ProvidersApiClient } from './providers-api';
import { loadProviderSurface } from './provider-surface';

function createMockApi(): ProvidersApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('loadProviderSurface', () => {
  it('returns providers with metrics from list endpoint', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { vendorId: 'v-1', nombre: 'Proveedor A', contacto: 'Juan', contrato: 'C-001' },
        { vendorId: 'v-2', nombre: 'Proveedor B' },
        { vendorId: 'v-3', nombre: 'Proveedor C', contacto: 'Maria' },
      ],
    });

    const result = await loadProviderSurface(api);

    expect(result.providers).toHaveLength(3);
    expect(result.totalProviders).toBe(3);
    expect(result.withContact).toBe(2);
    expect(result.withContract).toBe(1);
  });

  it('handles empty list', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    const result = await loadProviderSurface(api);

    expect(result.providers).toHaveLength(0);
    expect(result.totalProviders).toBe(0);
    expect(result.withContact).toBe(0);
    expect(result.withContract).toBe(0);
  });

  it('returns empty providers when list fails', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    const result = await loadProviderSurface(api);

    expect(result.providers).toHaveLength(0);
    expect(result.totalProviders).toBe(0);
  });

  it('counts contact and contract metrics correctly', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { vendorId: 'v-1', nombre: 'A', contacto: 'X', contrato: 'Y' },
        { vendorId: 'v-2', nombre: 'B', contacto: 'X' },
        { vendorId: 'v-3', nombre: 'C', contrato: 'Y' },
        { vendorId: 'v-4', nombre: 'D' },
      ],
    });

    const result = await loadProviderSurface(api);

    expect(result.totalProviders).toBe(4);
    expect(result.withContact).toBe(2);
    expect(result.withContract).toBe(2);
  });
});

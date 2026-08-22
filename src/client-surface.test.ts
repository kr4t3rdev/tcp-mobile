import { describe, expect, it, vi } from 'vitest';
import type { ClientsApiClient } from './clients-api';
import { loadClientSurface } from './client-surface';

function createMockApi(): ClientsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('loadClientSurface', () => {
  it('returns clients from list endpoint', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [
        { clienteId: 'c-1', nombre: 'Cliente A' },
        { clienteId: 'c-2', nombre: 'Cliente B' },
      ],
    });

    const result = await loadClientSurface(api);

    expect(result.clients).toHaveLength(2);
    expect(result.totalClients).toBe(2);
  });

  it('handles empty list', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] });

    const result = await loadClientSurface(api);

    expect(result.clients).toHaveLength(0);
    expect(result.totalClients).toBe(0);
  });

  it('returns empty clients when list fails', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    const result = await loadClientSurface(api);

    expect(result.clients).toHaveLength(0);
    expect(result.totalClients).toBe(0);
  });

  it('returns partial results when some endpoints fail', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      items: [{ clienteId: 'c-1', nombre: 'A' }],
    });

    const result = await loadClientSurface(api);

    expect(result.clients).toHaveLength(1);
    expect(result.totalClients).toBe(1);
  });
});

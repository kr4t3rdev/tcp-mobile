import { describe, expect, it, vi } from 'vitest';
import type { Provider } from '../sdks/mobile-v1/typescript/src/models/Provider';
import type { GetProvidersResponse } from '../sdks/mobile-v1/typescript/src/models/GetProvidersResponse';
import type { GetProvidersByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetProvidersByIdResponse';
import type { PostProvidersCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostProvidersCreateResponse';
import type { PutProvidersByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutProvidersByIdUpdateResponse';
import type { DeleteProvidersByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteProvidersByIdResponse';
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
    const items: Provider[] = [
      { vendorId: 'v-1', nombre: 'Proveedor A' },
      { vendorId: 'v-2', nombre: 'Proveedor B' },
    ];
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items } as GetProvidersResponse);

    const result = await providersApiClient(api).list();

    expect(result).toEqual({ items, total: 2 });
  });

  it('wraps empty list response', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] } as GetProvidersResponse);

    const result = await providersApiClient(api).list();

    expect(result).toEqual({ items: [], total: 0 });
  });

  it('delegates getById to SDK', async () => {
    const api = createMockApi();
    const provider: Provider = { vendorId: 'v-1', nombre: 'Test' };
    (api.getById as ReturnType<typeof vi.fn>).mockResolvedValue(provider as GetProvidersByIdResponse);

    const result = await providersApiClient(api).getById({ id: 'v-1' });

    expect(result).toEqual(provider);
    expect(api.getById).toHaveBeenCalledWith({ id: 'v-1' });
  });

  it('delegates create to SDK', async () => {
    const api = createMockApi();
    const created: Provider = { vendorId: 'v-new', nombre: 'New' };
    (api.create as ReturnType<typeof vi.fn>).mockResolvedValue(created as PostProvidersCreateResponse);

    const result = await providersApiClient(api).create({ nombre: 'New' });

    expect(result).toEqual(created);
    expect(api.create).toHaveBeenCalledWith({ nombre: 'New' });
  });

  it('delegates update to SDK', async () => {
    const api = createMockApi();
    const updated: Provider = { vendorId: 'v-1', nombre: 'Updated' };
    (api.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated as PutProvidersByIdUpdateResponse);

    const result = await providersApiClient(api).update('v-1', { nombre: 'Updated' });

    expect(result).toEqual(updated);
    expect(api.update).toHaveBeenCalledWith('v-1', { nombre: 'Updated' });
  });

  it('delegates remove to SDK', async () => {
    const api = createMockApi();
    const deleted: DeleteProvidersByIdResponse = { id: 'v-1', eliminado: true };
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

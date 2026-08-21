import { describe, expect, it, vi } from 'vitest';
import type { Client } from '../sdks/mobile-v1/typescript/src/models/Client';
import type { GetClientsResponse } from '../sdks/mobile-v1/typescript/src/models/GetClientsResponse';
import type { GetClientsByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetClientsByIdResponse';
import type { PostClientsCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostClientsCreateResponse';
import type { PutClientsByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutClientsByIdUpdateResponse';
import type { DeleteClientsByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteClientsByIdResponse';
import type { ClientsApiClient, ClientsListResult } from './clients-api';
import { isUnauthorizedResponse, clientsApiClient } from './clients-api';

function createMockApi(): ClientsApiClient {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

describe('clientsApiClient', () => {
  it('wraps list response into ClientsListResult', async () => {
    const api = createMockApi();
    const items: Client[] = [
      { clienteId: 'c-1', nombre: 'Cliente A' },
      { clienteId: 'c-2', nombre: 'Cliente B' },
    ];
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items } as GetClientsResponse);

    const result = await clientsApiClient(api).list();

    expect(result).toEqual({ items, total: 2 });
  });

  it('wraps empty list response', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockResolvedValue({ items: [] } as GetClientsResponse);

    const result = await clientsApiClient(api).list();

    expect(result).toEqual({ items: [], total: 0 });
  });

  it('delegates getById to SDK', async () => {
    const api = createMockApi();
    const client: Client = { clienteId: 'c-1', nombre: 'Test' };
    (api.getById as ReturnType<typeof vi.fn>).mockResolvedValue(client as GetClientsByIdResponse);

    const result = await clientsApiClient(api).getById({ id: 'c-1' });

    expect(result).toEqual(client);
    expect(api.getById).toHaveBeenCalledWith({ id: 'c-1' });
  });

  it('delegates create to SDK', async () => {
    const api = createMockApi();
    const created: Client = { clienteId: 'c-new', nombre: 'New' };
    (api.create as ReturnType<typeof vi.fn>).mockResolvedValue(created as PostClientsCreateResponse);

    const result = await clientsApiClient(api).create({ nombre: 'New' });

    expect(result).toEqual(created);
    expect(api.create).toHaveBeenCalledWith({ nombre: 'New' });
  });

  it('delegates update to SDK', async () => {
    const api = createMockApi();
    const updated: Client = { clienteId: 'c-1', nombre: 'Updated' };
    (api.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated as PutClientsByIdUpdateResponse);

    const result = await clientsApiClient(api).update('c-1', { nombre: 'Updated' });

    expect(result).toEqual(updated);
    expect(api.update).toHaveBeenCalledWith('c-1', { nombre: 'Updated' });
  });

  it('delegates remove to SDK', async () => {
    const api = createMockApi();
    const deleted: DeleteClientsByIdResponse = { id: 'c-1', eliminado: true };
    (api.remove as ReturnType<typeof vi.fn>).mockResolvedValue(deleted);

    const result = await clientsApiClient(api).remove('c-1');

    expect(result).toEqual(deleted);
    expect(api.remove).toHaveBeenCalledWith('c-1');
  });

  it('propagates errors from SDK', async () => {
    const api = createMockApi();
    (api.list as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network'));

    await expect(clientsApiClient(api).list()).rejects.toThrow('network');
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

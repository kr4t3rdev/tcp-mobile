import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { ClientsApi } from '../sdks/mobile-v1/typescript/src/apis/ClientsApi';
import type { Cliente } from '../sdks/mobile-v1/typescript/src/models/Cliente';
import type { ClienteListResponse } from '../sdks/mobile-v1/typescript/src/models/ClienteListResponse';
import type { ClienteDeleteResponse } from '../sdks/mobile-v1/typescript/src/models/ClienteDeleteResponse';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse as sdkIsUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export { isUnauthorizedResponse } from './business-api';

export interface ClientsApiClient {
  list(): Promise<ClienteListResponse>;
  getById(params: { id: string }): Promise<Cliente>;
  create(params: { nombre: string; direccion?: string | null; telefono?: string | null; logoUrl?: string | null; numeroCuentaCUP?: string | null; numeroCuentaUSD?: string | null; numeroContrato?: string | null }): Promise<Cliente>;
  update(id: string, params: { nombre?: string; direccion?: string | null; telefono?: string | null; logoUrl?: string | null; numeroCuentaCUP?: string | null; numeroCuentaUSD?: string | null; numeroContrato?: string | null }): Promise<Cliente>;
  remove(id: string): Promise<ClienteDeleteResponse>;
}

export interface ClientsListResult {
  items: Cliente[];
  total: number;
}

function safelyCall<T>(fn: () => Promise<T>, onUnauthorized?: UnauthorizedHandler): Promise<T> {
  return fn().catch((error) => {
    if (sdkIsUnauthorizedResponse(error)) onUnauthorized?.();
    throw error;
  });
}

export function clientsApiClient(raw: {
  list(): Promise<ClienteListResponse>;
  getById(params: { id: string }): Promise<Cliente>;
  create(params: { nombre: string }): Promise<Cliente>;
  update(id: string, params: { nombre?: string }): Promise<Cliente>;
  remove(id: string): Promise<ClienteDeleteResponse>;
}): ClientsApiClient {
  return {
    async list(): Promise<ClientsListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<Cliente> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<Cliente> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<Cliente> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<ClienteDeleteResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedClientsApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  onUnauthorized?: UnauthorizedHandler,
  _handleUnauthorized?: () => void,
  fetchApi?: FetchAPI,
): ClientsApiClient {
  const api = new ClientsApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    list: () => safelyCall(() => api.mobileGetClients(), onUnauthorized),
    getById: (params) => safelyCall(() => api.mobileGetClientsById(params), onUnauthorized),
    create: (params) => safelyCall(() => api.mobilePostClientsCreate({ clienteCreateRequest: params }), onUnauthorized),
    update: (id, params) => safelyCall(() => api.mobilePutClientsById({ id, clienteUpdateRequest: params }), onUnauthorized),
    remove: (id) => safelyCall(() => api.mobileDeleteClientsById({ id }), onUnauthorized),
  };
}

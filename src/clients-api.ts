import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { ClientsApi } from '../sdks/mobile-v1/typescript/src/apis/ClientsApi';
import type { Client } from '../sdks/mobile-v1/typescript/src/models/Client';
import type { GetClientsResponse } from '../sdks/mobile-v1/typescript/src/models/GetClientsResponse';
import type { GetClientsByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetClientsByIdResponse';
import type { PostClientsCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostClientsCreateResponse';
import type { PutClientsByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutClientsByIdUpdateResponse';
import type { DeleteClientsByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteClientsByIdResponse';
import { normalizeBasePath } from './sdk-client';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse as sdkIsUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export { isUnauthorizedResponse } from './business-api';

export interface ClientsApiClient {
  list(): Promise<GetClientsResponse>;
  getById(params: { id: string }): Promise<GetClientsByIdResponse>;
  create(params: { nombre: string; direccion?: string | null; telefono?: string | null; logoUrl?: string | null; numeroCuentaCUP?: string | null; numeroCuentaUSD?: string | null; numeroContrato?: string | null }): Promise<PostClientsCreateResponse>;
  update(id: string, params: { nombre?: string; direccion?: string | null; telefono?: string | null; logoUrl?: string | null; numeroCuentaCUP?: string | null; numeroCuentaUSD?: string | null; numeroContrato?: string | null }): Promise<PutClientsByIdUpdateResponse>;
  remove(id: string): Promise<DeleteClientsByIdResponse>;
}

export interface ClientsListResult {
  items: Client[];
  total: number;
}

function safelyCall<T>(fn: () => Promise<T>, onUnauthorized?: UnauthorizedHandler): Promise<T> {
  return fn().catch((error) => {
    if (sdkIsUnauthorizedResponse(error)) onUnauthorized?.();
    throw error;
  });
}

export function clientsApiClient(raw: {
  list(): Promise<GetClientsResponse>;
  getById(params: { id: string }): Promise<GetClientsByIdResponse>;
  create(params: { nombre: string }): Promise<PostClientsCreateResponse>;
  update(id: string, params: { nombre?: string }): Promise<PutClientsByIdUpdateResponse>;
  remove(id: string): Promise<DeleteClientsByIdResponse>;
}): ClientsApiClient {
  return {
    async list(): Promise<ClientsListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<GetClientsByIdResponse> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<PostClientsCreateResponse> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<PutClientsByIdUpdateResponse> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<DeleteClientsByIdResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedClientsApi(
  baseUrl: string,
  getToken: () => Promise<string>,
  onUnauthorized?: UnauthorizedHandler,
  _handleUnauthorized?: () => void,
  fetchApi?: FetchAPI,
): ClientsApiClient {
  const api = new ClientsApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: async () => getToken(),
    fetchApi,
  }));

  return {
    list: () => safelyCall(() => api.mobileGetClients(), onUnauthorized),
    getById: (params) => safelyCall(() => api.mobileGetClientsById(params), onUnauthorized),
    create: (params) => safelyCall(() => api.mobilePostClientsCreate({ postClientsCreateRequest: params }), onUnauthorized),
    update: (id, params) => safelyCall(() => api.mobilePutClientsByIdUpdate({ id, putClientsByIdUpdateRequest: params }), onUnauthorized),
    remove: (id) => safelyCall(() => api.mobileDeleteClientsById({ id }), onUnauthorized),
  };
}

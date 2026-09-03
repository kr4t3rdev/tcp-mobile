import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { ProvidersApi } from '../sdks/mobile-v1/typescript/src/apis/ProvidersApi';
import type { Proveedor } from '../sdks/mobile-v1/typescript/src/models/Proveedor';
import type { ProveedorListResponse } from '../sdks/mobile-v1/typescript/src/models/ProveedorListResponse';
import type { ProveedorDeleteResponse } from '../sdks/mobile-v1/typescript/src/models/ProveedorDeleteResponse';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export { isUnauthorizedResponse } from './business-api';

export interface ProvidersApiClient {
  list(): Promise<ProveedorListResponse>;
  getById(params: { id: string }): Promise<Proveedor>;
  create(params: { nombre: string; contacto?: string | null; direccion?: string | null; telefono?: string | null; cuentaCUP?: string | null; cuentaUSD?: string | null; logo?: string | null; contrato?: string | null }): Promise<Proveedor>;
  update(id: string, params: { nombre?: string; contacto?: string | null; direccion?: string | null; telefono?: string | null; cuentaCUP?: string | null; cuentaUSD?: string | null; logo?: string | null; contrato?: string | null }): Promise<Proveedor>;
  remove(id: string): Promise<ProveedorDeleteResponse>;
}

export interface ProvidersListResult {
  items: Proveedor[];
  total: number;
}

function safelyCall<T>(fn: () => Promise<T>, onUnauthorized?: UnauthorizedHandler): Promise<T> {
  return fn().catch((error) => {
    if (isUnauthorizedResponse(error)) onUnauthorized?.();
    throw error;
  });
}

export function providersApiClient(raw: {
  list(): Promise<ProveedorListResponse>;
  getById(params: { id: string }): Promise<Proveedor>;
  create(params: { nombre: string }): Promise<Proveedor>;
  update(id: string, params: { nombre?: string }): Promise<Proveedor>;
  remove(id: string): Promise<ProveedorDeleteResponse>;
}): ProvidersApiClient {
  return {
    async list(): Promise<ProvidersListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<Proveedor> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<Proveedor> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<Proveedor> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<ProveedorDeleteResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedProvidersApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  onUnauthorized?: UnauthorizedHandler,
  _handleUnauthorized?: () => void,
  fetchApi?: FetchAPI,
): ProvidersApiClient {
  const api = new ProvidersApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    list: () => safelyCall(() => api.mobileGetProviders(), onUnauthorized),
    getById: (params) => safelyCall(() => api.mobileGetProvidersById(params), onUnauthorized),
    create: (params) => safelyCall(() => api.mobilePostProvidersCreate({ proveedorCreateRequest: params }), onUnauthorized),
    update: (id, params) => safelyCall(() => api.mobilePutProvidersById({ id, proveedorUpdateRequest: params }), onUnauthorized),
    remove: (id) => safelyCall(() => api.mobileDeleteProvidersById({ id }), onUnauthorized),
  };
}

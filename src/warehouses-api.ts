import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { WarehousesApi } from '../sdks/mobile-v1/typescript/src/apis/WarehousesApi';
import type { Almacen } from '../sdks/mobile-v1/typescript/src/models/Almacen';
import type { AlmacenListResponse } from '../sdks/mobile-v1/typescript/src/models/AlmacenListResponse';
import type { AlmacenDeleteResponse } from '../sdks/mobile-v1/typescript/src/models/AlmacenDeleteResponse';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export { isUnauthorizedResponse } from './business-api';

export interface WarehousesApiClient {
  list(): Promise<AlmacenListResponse>;
  getById(params: { id: string }): Promise<Almacen>;
  create(params: { nombre: string }): Promise<Almacen>;
  update(id: string, params: { nombre?: string }): Promise<Almacen>;
  remove(id: string): Promise<AlmacenDeleteResponse>;
}

export interface WarehousesListResult {
  items: Almacen[];
  total: number;
}

function safelyCall<T>(fn: () => Promise<T>, onUnauthorized?: UnauthorizedHandler): Promise<T> {
  return fn().catch((error) => {
    if (isUnauthorizedResponse(error)) onUnauthorized?.();
    throw error;
  });
}

export function warehousesApiClient(raw: {
  list(): Promise<AlmacenListResponse>;
  getById(params: { id: string }): Promise<Almacen>;
  create(params: { nombre: string }): Promise<Almacen>;
  update(id: string, params: { nombre?: string }): Promise<Almacen>;
  remove(id: string): Promise<AlmacenDeleteResponse>;
}): WarehousesApiClient {
  return {
    async list(): Promise<WarehousesListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<Almacen> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<Almacen> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<Almacen> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<AlmacenDeleteResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedWarehousesApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  onUnauthorized?: UnauthorizedHandler,
  _handleUnauthorized?: () => void,
  fetchApi?: FetchAPI,
): WarehousesApiClient {
  const api = new WarehousesApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    list: () => safelyCall(() => api.mobileGetWarehouses(), onUnauthorized),
    getById: (params) => safelyCall(() => api.mobileGetWarehousesById(params), onUnauthorized),
    create: (params) => safelyCall(() => api.mobilePostWarehousesCreate({ almacenCreateRequest: params }), onUnauthorized),
    update: (id, params) => safelyCall(() => api.mobilePutWarehousesById({ id, almacenUpdateRequest: params }), onUnauthorized),
    remove: (id) => safelyCall(() => api.mobileDeleteWarehousesById({ id }), onUnauthorized),
  };
}

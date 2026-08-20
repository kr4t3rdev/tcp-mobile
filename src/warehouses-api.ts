import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import { WarehousesApi } from '../sdks/mobile-v1/typescript/src/apis/WarehousesApi';
import type { Warehouse } from '../sdks/mobile-v1/typescript/src/models/Warehouse';
import type { GetWarehousesResponse } from '../sdks/mobile-v1/typescript/src/models/GetWarehousesResponse';
import type { GetWarehousesByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetWarehousesByIdResponse';
import type { PostWarehousesCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostWarehousesCreateResponse';
import type { PutWarehousesByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutWarehousesByIdUpdateResponse';
import type { DeleteWarehousesByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteWarehousesByIdResponse';

export interface WarehousesApiClient {
  list(): Promise<GetWarehousesResponse>;
  getById(params: { id: string }): Promise<GetWarehousesByIdResponse>;
  create(params: { nombre: string }): Promise<PostWarehousesCreateResponse>;
  update(id: string, params: { nombre?: string }): Promise<PutWarehousesByIdUpdateResponse>;
  remove(id: string): Promise<DeleteWarehousesByIdResponse>;
}

export interface WarehousesListResult {
  items: Warehouse[];
  total: number;
}

export function isUnauthorizedResponse(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  return 'status' in error && (error as { status: unknown }).status === 401;
}

function safelyCall<T>(fn: () => Promise<T>): Promise<T> {
  return fn();
}

export function warehousesApiClient(raw: {
  list(): Promise<GetWarehousesResponse>;
  getById(params: { id: string }): Promise<GetWarehousesByIdResponse>;
  create(params: { nombre: string }): Promise<PostWarehousesCreateResponse>;
  update(id: string, params: { nombre?: string }): Promise<PutWarehousesByIdUpdateResponse>;
  remove(id: string): Promise<DeleteWarehousesByIdResponse>;
}): WarehousesApiClient {
  return {
    async list(): Promise<WarehousesListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<GetWarehousesByIdResponse> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<PostWarehousesCreateResponse> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<PutWarehousesByIdUpdateResponse> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<DeleteWarehousesByIdResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedWarehousesApi(
  baseUrl: string,
  getToken: () => Promise<string>,
  _onUnauthorized?: () => void,
  handleUnauthorized?: () => void,
): WarehousesApiClient {
  const api = new WarehousesApi(new Configuration({
    basePath: baseUrl,
    accessToken: async () => getToken(),
  }));

  return {
    list: () => safelyCall(() => api.mobileGetWarehouses()),
    getById: (params) => safelyCall(() => api.mobileGetWarehousesById(params)),
    create: (params) => safelyCall(() => api.mobilePostWarehousesCreate({ postWarehousesCreateRequest: params })),
    update: (id, params) => safelyCall(() => api.mobilePutWarehousesByIdUpdate({ id, putWarehousesByIdUpdateRequest: params })),
    remove: (id) => safelyCall(() => api.mobileDeleteWarehousesById({ id })),
  };
}

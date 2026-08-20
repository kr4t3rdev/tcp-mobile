import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import { ProvidersApi } from '../sdks/mobile-v1/typescript/src/apis/ProvidersApi';
import type { Provider } from '../sdks/mobile-v1/typescript/src/models/Provider';
import type { GetProvidersResponse } from '../sdks/mobile-v1/typescript/src/models/GetProvidersResponse';
import type { GetProvidersByIdResponse } from '../sdks/mobile-v1/typescript/src/models/GetProvidersByIdResponse';
import type { PostProvidersCreateResponse } from '../sdks/mobile-v1/typescript/src/models/PostProvidersCreateResponse';
import type { PutProvidersByIdUpdateResponse } from '../sdks/mobile-v1/typescript/src/models/PutProvidersByIdUpdateResponse';
import type { DeleteProvidersByIdResponse } from '../sdks/mobile-v1/typescript/src/models/DeleteProvidersByIdResponse';

export interface ProvidersApiClient {
  list(): Promise<GetProvidersResponse>;
  getById(params: { id: string }): Promise<GetProvidersByIdResponse>;
  create(params: { nombre: string; contacto?: string | null; direccion?: string | null; telefono?: string | null; cuentaCUP?: string | null; cuentaUSD?: string | null; logo?: string | null; contrato?: string | null }): Promise<PostProvidersCreateResponse>;
  update(id: string, params: { nombre?: string; contacto?: string | null; direccion?: string | null; telefono?: string | null; cuentaCUP?: string | null; cuentaUSD?: string | null; logo?: string | null; contrato?: string | null }): Promise<PutProvidersByIdUpdateResponse>;
  remove(id: string): Promise<DeleteProvidersByIdResponse>;
}

export interface ProvidersListResult {
  items: Provider[];
  total: number;
}

export function isUnauthorizedResponse(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  return 'status' in error && (error as { status: unknown }).status === 401;
}

function safelyCall<T>(fn: () => Promise<T>): Promise<T> {
  return fn();
}

export function providersApiClient(raw: {
  list(): Promise<GetProvidersResponse>;
  getById(params: { id: string }): Promise<GetProvidersByIdResponse>;
  create(params: { nombre: string }): Promise<PostProvidersCreateResponse>;
  update(id: string, params: { nombre?: string }): Promise<PutProvidersByIdUpdateResponse>;
  remove(id: string): Promise<DeleteProvidersByIdResponse>;
}): ProvidersApiClient {
  return {
    async list(): Promise<ProvidersListResult> {
      const response = await raw.list();
      return {
        items: response.items ?? [],
        total: (response.items ?? []).length,
      };
    },

    async getById(params: { id: string }): Promise<GetProvidersByIdResponse> {
      return raw.getById(params);
    },

    async create(params: { nombre: string }): Promise<PostProvidersCreateResponse> {
      return raw.create(params);
    },

    async update(id: string, params: { nombre?: string }): Promise<PutProvidersByIdUpdateResponse> {
      return raw.update(id, params);
    },

    async remove(id: string): Promise<DeleteProvidersByIdResponse> {
      return raw.remove(id);
    },
  };
}

export function createGeneratedProvidersApi(
  baseUrl: string,
  getToken: () => Promise<string>,
  _onUnauthorized?: () => void,
  handleUnauthorized?: () => void,
): ProvidersApiClient {
  const api = new ProvidersApi(new Configuration({
    basePath: baseUrl,
    accessToken: async () => getToken(),
  }));

  return {
    list: () => safelyCall(() => api.mobileGetProviders()),
    getById: (params) => safelyCall(() => api.mobileGetProvidersById(params)),
    create: (params) => safelyCall(() => api.mobilePostProvidersCreate({ postProvidersCreateRequest: params })),
    update: (id, params) => safelyCall(() => api.mobilePutProvidersByIdUpdate({ id, putProvidersByIdUpdateRequest: params })),
    remove: (id) => safelyCall(() => api.mobileDeleteProvidersById({ id })),
  };
}

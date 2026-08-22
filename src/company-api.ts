import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

export interface MiEmpresa {
  nombre?: string;
  razonSocial?: string;
  rfc?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  monedaPrincipal?: string;
}

export interface MiEmpresaApiClient {
  get(): Promise<MiEmpresa>;
  update(params: { nombre?: string; razonSocial?: string; rfc?: string; direccion?: string; telefono?: string; email?: string; monedaPrincipal?: string }): Promise<MiEmpresa>;
}

type FetchLike = typeof fetch;

/**
 * @description Creates the company client bound to the real /api/mi-empresa routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchLike} fetchApi - Optional injectable fetch for tests.
 * @returns {MiEmpresaApiClient} Company read/update backed by GET+PUT /api/mi-empresa.
 */
export function createCompanyApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): MiEmpresaApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });

  return {
    async get() {
      return http.get<MiEmpresa>('/api/mi-empresa');
    },
    async update(params) {
      return http.put<MiEmpresa>('/api/mi-empresa', params);
    },
  };
}

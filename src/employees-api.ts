import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

export interface Empleado {
  empleadoId: string;
  nombre: string;
  apellido: string;
  cedula?: string;
  cargo?: string;
  salario?: number;
  telefono?: string;
  email?: string;
  fechaIngreso?: string;
  estado: 'ACTIVO' | 'INACTIVO' | 'VACACIONES' | 'SUSPENDIDO';
  createdAt: string;
  updatedAt: string;
}

export interface EmpleadosResult { items: Empleado[]; total: number; }

export interface EmpleadosApiClient {
  list(): Promise<EmpleadosResult>;
  getById(id: string): Promise<Empleado>;
  create(params: { nombre: string; apellido: string; cedula?: string; cargo?: string; salario?: number }): Promise<Empleado>;
  update(id: string, params: { nombre?: string; cargo?: string; salario?: number; estado?: string }): Promise<Empleado>;
  remove(id: string): Promise<void>;
}

type FetchLike = typeof fetch;

function toResult(items: Empleado[]): EmpleadosResult {
  return { items, total: items.length };
}

/**
 * @description Creates the employees client bound to the real /api/empleados backend routes.
 * @param {string} baseUrl - API origin (e.g. https://host).
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchLike} fetchApi - Optional injectable fetch for tests.
 * @param {() => void} onUnauthorized - Invoked on 401/403 responses.
 * @returns {EmpleadosApiClient} Employees operations.
 */
export function createEmpleadosApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): EmpleadosApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  const root = '/api/empleados';

  return {
    async list() {
      const data = await http.get<Empleado[] | { items?: Empleado[] }>(root);
      return toResult(Array.isArray(data) ? data : (data.items ?? []));
    },
    async getById(id) {
      return http.get<Empleado>(`${root}/${id}`);
    },
    async create(params) {
      return http.post<Empleado>(root, params);
    },
    async update(id, params) {
      return http.put<Empleado>(`${root}/${id}`, params);
    },
    async remove(id) {
      await http.del(`${root}/${id}`);
    },
  };
}

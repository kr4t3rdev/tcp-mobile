import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

export interface Vacacion {
  vacacionId: string;
  empleadoId: string;
  empleadoNombre?: string;
  fechaInicio: string;
  fechaFin: string;
  diasSolicitados: number;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'EN_CURSO' | 'FINALIZADA';
  motivo?: string;
  aprobadoPor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VacacionesResult { items: Vacacion[]; total: number; }

export interface VacacionesApiClient {
  list(params?: { empleadoId?: string }): Promise<VacacionesResult>;
  getById(id: string): Promise<Vacacion>;
  create(params: { empleadoId: string; fechaInicio: string; fechaFin: string; motivo?: string }): Promise<Vacacion>;
  approve(id: string): Promise<Vacacion>;
  reject(id: string, params: { motivo: string }): Promise<Vacacion>;
  remove(id: string): Promise<void>;
}

type FetchLike = typeof fetch;

const STATUS_TO_MOBILE: Record<string, Vacacion['estado']> = {
  pending: 'PENDIENTE',
  approved: 'APROBADA',
  rejected: 'RECHAZADA',
};

/** Maps a backend vacation record (English fields) to the mobile model (Spanish fields). */
function mapVacacion(raw: Record<string, unknown>): Vacacion {
  const status = raw.status as string | undefined;
  return {
    ...raw,
    vacacionId: (raw.vacationId ?? raw.vacacionId) as string,
    empleadoId: (raw.employeeId ?? raw.empleadoId) as string,
    fechaInicio: (raw.startDate ?? raw.fechaInicio) as string,
    fechaFin: (raw.endDate ?? raw.fechaFin) as string,
    motivo: (raw.reason ?? raw.motivo) as string | undefined,
    estado: (status && STATUS_TO_MOBILE[status]) || (raw.estado as Vacacion['estado']),
  } as Vacacion;
}

/** Maps the mobile model to the backend create-request body. */
function toCreateBody(params: { empleadoId: string; fechaInicio: string; fechaFin: string; motivo?: string }) {
  return {
    employeeId: params.empleadoId,
    startDate: params.fechaInicio,
    endDate: params.fechaFin,
    reason: params.motivo,
  };
}

/**
 * @description Creates the vacations client bound to the real /api/empleados/vacaciones routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchLike} fetchApi - Optional injectable fetch for tests.
 * @param {() => void} onUnauthorized - Invoked on 401/403 responses.
 * @returns {VacacionesApiClient} Vacation operations.
 */
export function createVacacionesApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): VacacionesApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  const root = '/api/empleados/vacaciones';

  return {
    async list(params) {
      const data = await http.get<unknown[]>(root, { qs: { employeeId: params?.empleadoId } });
      const items = data.map((raw) => mapVacacion(raw as Record<string, unknown>));
      return { items, total: items.length };
    },
    async getById(id) {
      return mapVacacion(await http.get<Record<string, unknown>>(`${root}/${id}`));
    },
    async create(params) {
      return mapVacacion(await http.post<Record<string, unknown>>(root, toCreateBody(params)));
    },
    async approve(id) {
      return mapVacacion(await http.put<Record<string, unknown>>(`${root}/${id}`, { status: 'approved' }));
    },
    async reject(id, _params) {
      return mapVacacion(await http.put<Record<string, unknown>>(`${root}/${id}`, { status: 'rejected' }));
    },
    async remove(id) {
      await http.del(`${root}/${id}`);
    },
  };
}

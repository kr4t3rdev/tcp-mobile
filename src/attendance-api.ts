import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

export interface Asistencia {
  asistenciaId: string;
  empleadoId: string;
  empleadoNombre?: string;
  fecha: string;
  horaEntrada: string;
  horaSalida?: string | null;
  horasTrabajadas?: number;
  estado: 'PRESENTE' | 'TARDE' | 'AUSENTE' | 'PERMISO';
  observaciones?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AsistenciaResult { items: Asistencia[]; total: number; }

export interface AsistenciaApiClient {
  list(params?: { empleadoId?: string; fecha?: string }): Promise<AsistenciaResult>;
  getById(id: string): Promise<Asistencia>;
  registerEntrada(params: { empleadoId: string }): Promise<Asistencia>;
  registerSalida(empleadoId: string): Promise<Asistencia>;
}

type FetchLike = typeof fetch;

/** Maps a backend attendance record (English fields) to the mobile model (Spanish fields). */
function mapAsistencia(raw: Record<string, unknown>): Asistencia {
  return {
    ...raw,
    asistenciaId: (raw.attendanceId ?? raw.asistenciaId) as string,
    empleadoId: (raw.employeeId ?? raw.empleadoId) as string,
    fecha: (raw.date ?? raw.fecha) as string,
    horaEntrada: (raw.checkIn ?? raw.horaEntrada) as string,
    horaSalida: (raw.checkOut ?? raw.horaSalida) as string | null | undefined,
    horasTrabajadas: (raw.totalHours ?? raw.horasTrabajadas) as number | undefined,
  } as Asistencia;
}

/**
 * @description Creates the attendance client bound to the real /api/empleados/asistencia routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchLike} fetchApi - Optional injectable fetch for tests.
 * @param {() => void} onUnauthorized - Invoked on 401/403 responses.
 * @returns {AsistenciaApiClient} Attendance operations.
 */
export function createAsistenciaApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): AsistenciaApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  const root = '/api/empleados/asistencia';

  return {
    async list(params) {
      const data = await http.get<unknown[]>(root, {
        qs: {
          employeeId: params?.empleadoId,
          date: params?.fecha,
        },
      });
      const items = data.map((raw) => mapAsistencia(raw as Record<string, unknown>));
      return { items, total: items.length };
    },
    async getById(id) {
      const raw = await http.get<Record<string, unknown>>(`${root}/${id}`);
      return mapAsistencia(raw);
    },
    async registerEntrada(params) {
      const raw = await http.post<Record<string, unknown>>(root, {
        employeeId: params.empleadoId,
        action: 'checkin',
      });
      return mapAsistencia(raw);
    },
    async registerSalida(empleadoId) {
      const raw = await http.post<Record<string, unknown>>(root, {
        employeeId: empleadoId,
        action: 'checkout',
      });
      return mapAsistencia(raw);
    },
  };
}

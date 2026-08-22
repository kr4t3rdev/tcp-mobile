import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

export interface NominaItem {
  nominaId: string;
  empleadoId: string;
  empleadoNombre?: string;
  periodo: string;
  salarioBase: number;
  bonificaciones?: number;
  deducciones?: number;
  neto: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA';
  fechaPago?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NominaResult { items: NominaItem[]; total: number; }

export interface NominaApiClient {
  list(params?: { empleadoId?: string; periodo?: string }): Promise<NominaResult>;
  getById(id: string): Promise<NominaItem>;
  generate(params: { periodo: string; empleadoIds?: string[] }): Promise<NominaResult>;
  update(id: string, params: { salarioBase?: number; bonificaciones?: number; deducciones?: number; observaciones?: string }): Promise<NominaItem>;
  remove(id: string): Promise<void>;
}

type FetchLike = typeof fetch;

/** Maps a backend payroll record (Prisma pagosalario fields) to the mobile model. */
function mapNomina(raw: Record<string, unknown>): NominaItem {
  return {
    ...raw,
    nominaId: (raw.pagoSalarioId ?? raw.payrollId ?? raw.nominaId) as string,
    salarioBase: (raw.salarioBases ?? raw.salarioBase) as number | undefined,
    neto: (raw.netoPagar ?? raw.neto) as number | undefined,
  } as NominaItem;
}

/**
 * @description Creates the payroll client bound to the real /api/empleados/nomina routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchLike} fetchApi - Optional injectable fetch for tests.
 * @param {() => void} onUnauthorized - Invoked on 401/403 responses.
 * @returns {NominaApiClient} Payroll operations.
 */
export function createNominaApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): NominaApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  const root = '/api/empleados/nomina';

  return {
    async list(params) {
      const data = await http.get<unknown[]>(root, {
        qs: {
          employeeId: params?.empleadoId,
          periodo: params?.periodo,
        },
      });
      const items = data.map((raw) => mapNomina(raw as Record<string, unknown>));
      return { items, total: items.length };
    },
    async getById(id) {
      return mapNomina(await http.get<Record<string, unknown>>(`${root}/${id}`));
    },
    async generate(params) {
      const body = {
        periodo: params.periodo,
        includeVacationAccrual: true,
        ...(params.empleadoIds ? { employeeIds: params.empleadoIds } : {}),
      };
      const data = await http.post<{ payrolls?: unknown[] } | unknown[]>(root, body);
      const records = Array.isArray(data) ? data : (data.payrolls ?? []);
      const items = records.map((raw) => mapNomina(raw as Record<string, unknown>));
      return { items, total: items.length };
    },
    async update(id, params) {
      const body: Record<string, unknown> = {};
      if (params.salarioBase !== undefined) body.salario = params.salarioBase;
      if (params.bonificaciones !== undefined) body.bonificaciones = params.bonificaciones;
      if (params.deducciones !== undefined) body.deducciones = params.deducciones;
      if (params.observaciones !== undefined) body.observaciones = params.observaciones;
      return mapNomina(await http.put<Record<string, unknown>>(`${root}/${id}`, body));
    },
    async remove(id) {
      await http.del(`${root}/${id}`);
    },
  };
}

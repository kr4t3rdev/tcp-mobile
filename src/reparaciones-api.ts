import { createHttpClient, type HttpClientOptions } from './http-client';

export type EstadoOrden =
  | 'RECIBIDO'
  | 'EN_DIAGNOSTICO'
  | 'ESPERANDO_APROBACION'
  | 'EN_REPARACION'
  | 'ESPERANDO_REPUESTOS'
  | 'TERMINADO'
  | 'ENTREGADO'
  | 'CANCELADO';

export interface ReparacionOrden {
  ordenId: string;
  numeroOrden: number;
  clienteId: string;
  clienteNombre?: string;
  equipoTipoId: string;
  equipoTipoNombre?: string;
  marca?: string;
  modelo?: string | null;
  numeroSerie?: string | null;
  problemaReportado?: string;
  estado: string;
  prioridad?: string;
  esGarantia: boolean;
  total?: number;
  createdAt: string;
  updatedAt: string;
  tecnico?: { nombre: string; apellido: string };
}

export interface ReparacionesListResult {
  items: ReparacionOrden[];
  total: number;
}

export interface ReparacionesApiClient {
  list(): Promise<ReparacionesListResult>;
  getById(id: string): Promise<ReparacionOrden>;
  create(params: {
    clienteId: string;
    equipoTipoId: string;
    marca: string;
    modelo?: string;
    numeroSerie?: string;
    problemaReportado: string;
    prioridad?: string;
    observaciones?: string;
    tecnicoId?: string;
  }): Promise<ReparacionOrden>;
  update(id: string, params: {
    estado?: EstadoOrden;
    problemaReportado?: string;
  }): Promise<ReparacionOrden>;
}

function toOrden(raw: any): ReparacionOrden {
  return {
    ordenId: raw.id ?? raw.ordenReparacionId ?? '',
    numeroOrden: raw.numeroOrden ?? 0,
    clienteId: raw.clienteId ?? '',
    clienteNombre: raw.cliente?.nombre ?? raw.clienteNombre,
    equipoTipoId: raw.equipoTipoId ?? '',
    equipoTipoNombre: raw.equipoTipo?.nombre ?? raw.equipoTipoNombre,
    marca: raw.marca,
    modelo: raw.modelo ?? null,
    numeroSerie: raw.numeroSerie ?? null,
    problemaReportado: raw.problemaReportado,
    estado: raw.estado,
    prioridad: raw.prioridad,
    esGarantia: Boolean(raw.esGarantia),
    total: raw.total != null ? Number(raw.total) : undefined,
    createdAt: raw.createdAt ? String(raw.createdAt) : '',
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : '',
    tecnico: raw.tecnico,
  };
}

export function createReparacionesApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: typeof fetch,
  onUnauthorized?: () => void | Promise<void>,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): ReparacionesApiClient {
  const http = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });

  return {
    async list() {
      const data: any = await http.get('/api/reparaciones/ordenes');
      const rows = Array.isArray(data) ? data : (data.items ?? []);
      const items = rows.map(toOrden);
      return { items, total: items.length };
    },
    async getById(id) {
      return toOrden(await http.get(`/api/reparaciones/ordenes/${id}`));
    },
    async create(params) {
      const data = await http.post<{ orden?: any; recibo?: any }>('/api/reparaciones/ordenes', params);
      return toOrden(data.orden ?? data);
    },
    async update(id, params) {
      const data = await http.put<{ orden?: any } | any>(`/api/reparaciones/ordenes/${id}`, params);
      return toOrden(data.orden ?? data);
    },
  };
}
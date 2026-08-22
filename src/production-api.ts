import { createHttpClient, type HttpClient, type HttpClientOptions } from './http-client';

type FetchLike = typeof fetch;

export interface Produccion {
  produccionId: string;
  productoId: string;
  productoNombre?: string;
  cantidadProducida: number;
  cantidadPlaneada: number;
  fechaInicio: string;
  fechaFin?: string | null;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADA' | 'CANCELADA';
  observaciones?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProduccionResult { items: Produccion[]; total: number; }

export interface ProduccionApiClient {
  list(): Promise<ProduccionResult>;
  getById(id: string): Promise<Produccion>;
  create(params: { productoId: string; cantidadProducida: number; cantidadPlaneada: number; fechaInicio: string; observaciones?: string }): Promise<Produccion>;
  update(id: string, params: { estado?: string; cantidadProducida?: number; fechaFin?: string }): Promise<Produccion>;
  remove(id: string): Promise<void>;
}

interface BackendOrden {
  ordenProduccionId: string;
  estado: string;
  cantidad: number;
  observaciones?: string;
  fechaProduccion?: string;
  receta?: {
    recetaId?: string;
    Producto?: { id?: string; nombre?: string };
    ingredientes?: Array<{ Producto?: { id?: string; nombre?: string; precioCosto?: number; stock?: number } }>;
  };
}

function ordenToProduccion(o: BackendOrden): Produccion {
  const pid = o.receta?.Producto?.id ?? '';
  const pName = o.receta?.Producto?.nombre ?? '';
  return {
    produccionId: o.ordenProduccionId,
    productoId: pid,
    productoNombre: pName,
    cantidadProducida: o.cantidad,
    cantidadPlaneada: o.cantidad,
    fechaInicio: o.fechaProduccion ?? new Date().toISOString(),
    estado: (o.estado as Produccion['estado']) ?? 'PENDIENTE',
    observaciones: o.observaciones,
    createdAt: o.fechaProduccion ?? new Date().toISOString(),
    updatedAt: o.fechaProduccion ?? new Date().toISOString(),
  };
}

export function createProduccionApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchLike,
  onUnauthorized?: () => void,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): ProduccionApiClient {
  const http: HttpClient = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  const root = '/api/produccion/ordenes';
  return {
    async list() {
      const data = await http.get<{ data?: BackendOrden[]; meta?: { total?: number } }>(root);
      const items = (data.data ?? []).map(ordenToProduccion);
      return { items, total: data.meta?.total ?? items.length };
    },
    async getById(id) {
      return http.get<BackendOrden>(`${root}/${id}`).then(ordenToProduccion);
    },
    async create(params) {
      const body = {
        recetaId: params.productoId,
        cantidad: params.cantidadPlaneada,
        observaciones: params.observaciones,
        fechaProduccion: params.fechaInicio,
      };
      return http.post<BackendOrden>(root, { body: JSON.stringify(body) }).then(ordenToProduccion);
    },
    async update(id, params) {
      const statusActions: Record<string, string> = { EN_PROCESO: 'aprobar', COMPLETADA: 'completar', CANCELADA: 'cancelar' };
      if (params.estado && statusActions[params.estado]) {
        await http.post(`${root}/${id}/${statusActions[params.estado]}`, { body: '{}' });
        return http.get<BackendOrden>(`${root}/${id}`).then(ordenToProduccion);
      }
      return http.get<BackendOrden>(`${root}/${id}`).then(ordenToProduccion);
    },
    async remove(id) {
      await http.post(`${root}/${id}/cancelar`, { body: '{}' });
    },
  };
}

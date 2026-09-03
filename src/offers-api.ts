export interface Oferta {
  ofertaId: string;
  numeroOferta: string;
  clienteId: string;
  clienteNombre?: string;
  fechaEmision: string;
  fechaVencimiento?: string | null;
  estado: 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA' | 'FACTURADA';
  subtotal: number;
  impuestos: number;
  total: number;
  observaciones?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfertasListResult { items: Oferta[]; total: number; }

export interface OfertasApiClient {
  list(): Promise<OfertasListResult>;
  getById(id: string): Promise<Oferta>;
}

export function createOfertasApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: typeof fetch,
  onUnauthorized?: () => void | Promise<void>,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): OfertasApiClient {
  const http = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  return {
    async list() {
      const data = await http.get<{ items?: Oferta[] }>('/api/mobile/offers');
      const items = data.items ?? [];
      return { items, total: items.length };
    },
    async getById(id) {
      return http.get<Oferta>(`/api/mobile/offers/${id}`);
    },
  };
}
import { createHttpClient, type HttpClientOptions } from './http-client';

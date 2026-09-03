import { createHttpClient, type HttpClientOptions } from './http-client';

export interface Factura {
  facturaId: string;
  numeroFactura: string;
  tipoDocumento: string;
  clienteId: string;
  clienteNombre?: string;
  ventaId?: string | null;
  subtotal: number;
  impuestos: number;
  descuento: number;
  total: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA';
  fechaEmision: string;
  fechaVencimiento?: string | null;
  observaciones?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FacturasListResult { items: Factura[]; total: number; }

interface FacturasListResponse {
  items?: Factura[];
  pagination?: { total?: number };
}

export interface FacturasApiClient {
  list(): Promise<FacturasListResult>;
  getById(id: string): Promise<Factura>;
}

export function createFacturasApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: typeof fetch,
  onUnauthorized?: () => void | Promise<void>,
  options?: Partial<Pick<HttpClientOptions, 'retry' | 'refreshOnUnauthorized'>>,
): FacturasApiClient {
  const http = createHttpClient({ baseUrl, getToken, fetchApi, onUnauthorized, ...options });
  return {
    async list() {
      const data = await http.get<FacturasListResponse>('/api/mobile/invoicing');
      const items = data.items ?? [];
      return { items, total: data.pagination?.total ?? items.length };
    },
    async getById(id) {
      return http.get<Factura>(`/api/mobile/invoicing/${id}`);
    },
  };
}

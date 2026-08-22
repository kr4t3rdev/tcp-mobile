export interface Factura {
  facturaId: string;
  clienteId: string;
  ventaId?: string | null;
  monto: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'VENCIDA' | 'CANCELADA';
  fechaVencimiento?: string | null;
  descripcion?: string | null;
  createdAt: string;
  updatedAt: string;
  cliente?: { nombre: string };
}

export interface FacturasListResult { items: Factura[]; total: number; }

export interface FacturasApiClient {
  list(): Promise<FacturasListResult>;
  getById(id: string): Promise<Factura>;
  create(params: { clienteId: string; monto: number; fechaVencimiento?: string; descripcion?: string }): Promise<Factura>;
  update(id: string, params: { estado?: string; monto?: number }): Promise<Factura>;
  remove(id: string): Promise<void>;
}

export function createFacturasApiClient(baseUrl: string, getToken: () => Promise<string>): FacturasApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Factura[] }>('/api/mobile/invoicing'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Factura>(`/api/mobile/invoicing/${id}`); },
    async create(params) { return request<Factura>('/api/mobile/invoicing', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Factura>(`/api/mobile/invoicing/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/invoicing/${id}`, { method: 'DELETE' }); },
  };
}

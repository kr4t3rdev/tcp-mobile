export interface Compra {
  compraId: string;
  proveedorId: string;
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  descripcion?: string | null;
  estado: 'PENDIENTE' | 'COMPLETADA' | 'CANCELADA';
  createdAt: string;
  updatedAt: string;
  proveedor?: { nombre: string };
  producto?: { nombre: string; codigoInterno?: string | null };
}

export interface ComprasListResult { items: Compra[]; total: number; }

export interface ComprasApiClient {
  list(): Promise<ComprasListResult>;
  getById(id: string): Promise<Compra>;
  create(params: { proveedorId: string; productoId: string; cantidad: number; precioUnitario: number; descripcion?: string }): Promise<Compra>;
  remove(id: string): Promise<void>;
}

export function createComprasApiClient(baseUrl: string, getToken: () => Promise<string>): ComprasApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Compra[] }>('/api/mobile/purchases'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Compra>(`/api/mobile/purchases/${id}`); },
    async create(params) { return request<Compra>('/api/mobile/purchases', { method: 'POST', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/purchases/${id}`, { method: 'DELETE' }); },
  };
}

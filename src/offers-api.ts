export interface Oferta {
  ofertaId: string;
  nombre: string;
  descripcion?: string | null;
  descuento: number;
  fechaInicio: string;
  fechaFin: string;
  estado: 'ACTIVA' | 'INACTIVA' | 'VENCIDA';
  createdAt: string;
  updatedAt: string;
}

export interface OfertasListResult { items: Oferta[]; total: number; }

export interface OfertasApiClient {
  list(): Promise<OfertasListResult>;
  getById(id: string): Promise<Oferta>;
  create(params: { nombre: string; descuento: number; fechaInicio: string; fechaFin: string; descripcion?: string }): Promise<Oferta>;
  update(id: string, params: { nombre?: string; descuento?: number; estado?: string }): Promise<Oferta>;
  remove(id: string): Promise<void>;
}

export function createOfertasApiClient(baseUrl: string, getToken: () => Promise<string>): OfertasApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Oferta[] }>('/api/mobile/offers'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Oferta>(`/api/mobile/offers/${id}`); },
    async create(params) { return request<Oferta>('/api/mobile/offers', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Oferta>(`/api/mobile/offers/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/offers/${id}`, { method: 'DELETE' }); },
  };
}

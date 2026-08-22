export interface Servicio {
  servicioId: string;
  nombre: string;
  descripcion?: string | null;
  precio: number;
  estado: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
  updatedAt: string;
}

export interface ServiciosListResult { items: Servicio[]; total: number; }

export interface ServiciosApiClient {
  list(): Promise<ServiciosListResult>;
  getById(id: string): Promise<Servicio>;
  create(params: { nombre: string; precio: number; descripcion?: string }): Promise<Servicio>;
  update(id: string, params: { nombre?: string; precio?: number; estado?: string }): Promise<Servicio>;
  remove(id: string): Promise<void>;
}

export function createServiciosApiClient(baseUrl: string, getToken: () => Promise<string>): ServiciosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Servicio[] }>('/api/mobile/services'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Servicio>(`/api/mobile/services/${id}`); },
    async create(params) { return request<Servicio>('/api/mobile/services', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Servicio>(`/api/mobile/services/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/services/${id}`, { method: 'DELETE' }); },
  };
}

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

export function createProduccionApiClient(baseUrl: string, getToken: () => Promise<string>): ProduccionApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Produccion[] }>('/api/mobile/production'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Produccion>(`/api/mobile/production/${id}`); },
    async create(params) { return request<Produccion>('/api/mobile/production', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Produccion>(`/api/mobile/production/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/production/${id}`, { method: 'DELETE' }); },
  };
}

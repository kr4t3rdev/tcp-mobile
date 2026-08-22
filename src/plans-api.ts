export interface Plan {
  planId: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  moneda: string;
  usuariosMax: number;
  almacenMax: number;
  productosMax: number;
  features: string[];
  estado: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
  updatedAt: string;
}

export interface PlanesResult { items: Plan[]; total: number; }

export interface PlanesApiClient {
  list(): Promise<PlanesResult>;
  getById(id: string): Promise<Plan>;
  create(params: { nombre: string; precio: number; usuariosMax: number; features?: string[] }): Promise<Plan>;
  update(id: string, params: { precio?: number; usuariosMax?: number; estado?: string }): Promise<Plan>;
  remove(id: string): Promise<void>;
}

export function createPlanesApiClient(baseUrl: string, getToken: () => Promise<string>, fetchApi: typeof fetch = fetch): PlanesApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetchApi(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Plan[] }>('/api/mobile/plans'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Plan>(`/api/mobile/plans/${id}`); },
    async create(params) { return request<Plan>('/api/mobile/plans', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Plan>(`/api/mobile/plans/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/plans/${id}`, { method: 'DELETE' }); },
  };
}

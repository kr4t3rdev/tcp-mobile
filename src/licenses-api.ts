export interface Licencia {
  licenciaId: string;
  tenantId: string;
  tenantNombre?: string;
  planId: string;
  planNombre?: string;
  estado: 'ACTIVA' | 'SUSPENDIDA' | 'VENCIDA' | 'REVOCADA';
  fechaInicio: string;
  fechaFin: string;
  usuariosMax: number;
  usuariosActivos: number;
  createdAt: string;
  updatedAt: string;
}

export interface LicenciasResult { items: Licencia[]; total: number; }

export interface LicenciasApiClient {
  list(): Promise<LicenciasResult>;
  getById(id: string): Promise<Licencia>;
  create(params: { tenantId: string; planId: string; fechaInicio: string; fechaFin: string }): Promise<Licencia>;
  update(id: string, params: { estado?: string; fechaFin?: string }): Promise<Licencia>;
  remove(id: string): Promise<void>;
}

export function createLicenciasApiClient(baseUrl: string, getToken: () => Promise<string>): LicenciasApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Licencia[] }>('/api/mobile/licenses'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Licencia>(`/api/mobile/licenses/${id}`); },
    async create(params) { return request<Licencia>('/api/mobile/licenses', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Licencia>(`/api/mobile/licenses/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/licenses/${id}`, { method: 'DELETE' }); },
  };
}

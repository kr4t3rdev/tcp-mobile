export interface Vacacion {
  vacacionId: string;
  empleadoId: string;
  empleadoNombre?: string;
  fechaInicio: string;
  fechaFin: string;
  diasSolicitados: number;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'EN_CURSO' | 'FINALIZADA';
  motivo?: string;
  aprobadoPor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VacacionesResult { items: Vacacion[]; total: number; }

export interface VacacionesApiClient {
  list(params?: { empleadoId?: string }): Promise<VacacionesResult>;
  getById(id: string): Promise<Vacacion>;
  create(params: { empleadoId: string; fechaInicio: string; fechaFin: string; motivo?: string }): Promise<Vacacion>;
  approve(id: string): Promise<Vacacion>;
  reject(id: string, params: { motivo: string }): Promise<Vacacion>;
}

export function createVacacionesApiClient(baseUrl: string, getToken: () => Promise<string>): VacacionesApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list(params) { const data = await request<{ items?: Vacacion[] }>('/api/mobile/vacations'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Vacacion>(`/api/mobile/vacations/${id}`); },
    async create(params) { return request<Vacacion>('/api/mobile/vacations', { method: 'POST', body: JSON.stringify(params) }); },
    async approve(id) { return request<Vacacion>(`/api/mobile/vacations/${id}/approve`, { method: 'POST' }); },
    async reject(id, params) { return request<Vacacion>(`/api/mobile/vacations/${id}/reject`, { method: 'POST', body: JSON.stringify(params) }); },
  };
}

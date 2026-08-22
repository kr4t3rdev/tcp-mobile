export interface Contrato {
  contratoId: string;
  clienteId: string;
  titulo: string;
  descripcion?: string | null;
  monto: number;
  estado: 'ACTIVO' | 'FINALIZADO' | 'CANCELADO';
  fechaInicio: string;
  fechaFin?: string | null;
  createdAt: string;
  updatedAt: string;
  cliente?: { nombre: string };
}

export interface ContratosListResult { items: Contrato[]; total: number; }

export interface ContratosApiClient {
  list(): Promise<ContratosListResult>;
  getById(id: string): Promise<Contrato>;
  create(params: { clienteId: string; titulo: string; monto: number; fechaInicio: string; fechaFin?: string; descripcion?: string }): Promise<Contrato>;
  update(id: string, params: { titulo?: string; monto?: number; estado?: string }): Promise<Contrato>;
  remove(id: string): Promise<void>;
}

export function createContratosApiClient(baseUrl: string, getToken: () => Promise<string>): ContratosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Contrato[] }>('/api/mobile/contracts'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Contrato>(`/api/mobile/contracts/${id}`); },
    async create(params) { return request<Contrato>('/api/mobile/contracts', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Contrato>(`/api/mobile/contracts/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/contracts/${id}`, { method: 'DELETE' }); },
  };
}

export interface Gasto {
  gastoId: string;
  conceptoId: string;
  conceptoNombre?: string;
  monto: number;
  descripcion?: string;
  fecha: string;
  comprobante?: string;
  estado: 'REGISTRADO' | 'APROBADO' | 'RECHAZADO';
  createdAt: string;
  updatedAt: string;
}

export interface GastosResult { items: Gasto[]; total: number; }

export interface GastosApiClient {
  list(params?: { conceptoId?: string; fecha?: string }): Promise<GastosResult>;
  getById(id: string): Promise<Gasto>;
  create(params: { conceptoId: string; monto: number; descripcion?: string; fecha: string; comprobante?: string }): Promise<Gasto>;
  remove(id: string): Promise<void>;
}

export function createGastosApiClient(baseUrl: string, getToken: () => Promise<string>, fetchApi: typeof fetch = fetch): GastosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetchApi(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list(params) { const data = await request<{ items?: Gasto[] }>('/api/mobile/expenses'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Gasto>(`/api/mobile/expenses/${id}`); },
    async create(params) { return request<Gasto>('/api/mobile/expenses', { method: 'POST', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/expenses/${id}`, { method: 'DELETE' }); },
  };
}

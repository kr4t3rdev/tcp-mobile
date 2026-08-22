export interface Referido {
  referidoId: string;
  referidoPor: string;
  clienteId?: string;
  clienteNombre?: string;
  estado: 'PENDIENTE' | 'ACTIVO' | 'COMPLETADO';
  recompensa?: number;
  fechaRegistro: string;
  fechaActivacion?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferidosResult { items: Referido[]; total: number; }

export interface ReferidosApiClient {
  list(): Promise<ReferidosResult>;
  getStats(): Promise<{ total: number; activos: number; recompensas: number }>;
  create(params: { clienteId: string }): Promise<Referido>;
}

export function createReferidosApiClient(baseUrl: string, getToken: () => Promise<string>, fetchApi: typeof fetch = fetch): ReferidosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetchApi(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Referido[] }>('/api/mobile/referrals'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getStats() { return request('/api/mobile/referrals/stats'); },
    async create(params) { return request<Referido>('/api/mobile/referrals', { method: 'POST', body: JSON.stringify(params) }); },
  };
}

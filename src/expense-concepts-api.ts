export interface ConceptoGasto {
  conceptoId: string;
  nombre: string;
  descripcion?: string;
  categoria?: string;
  estado: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
  updatedAt: string;
}

export interface ConceptosGastoResult { items: ConceptoGasto[]; total: number; }

export interface ConceptosGastoApiClient {
  list(): Promise<ConceptosGastoResult>;
  getById(id: string): Promise<ConceptoGasto>;
  create(params: { nombre: string; descripcion?: string; categoria?: string }): Promise<ConceptoGasto>;
  update(id: string, params: { nombre?: string; estado?: string }): Promise<ConceptoGasto>;
  remove(id: string): Promise<void>;
}

export function createConceptosGastoApiClient(baseUrl: string, getToken: () => Promise<string>, fetchApi: typeof fetch = fetch): ConceptosGastoApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetchApi(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: ConceptoGasto[] }>('/api/mobile/expense-concepts'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<ConceptoGasto>(`/api/mobile/expense-concepts/${id}`); },
    async create(params) { return request<ConceptoGasto>('/api/mobile/expense-concepts', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<ConceptoGasto>(`/api/mobile/expense-concepts/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/expense-concepts/${id}`, { method: 'DELETE' }); },
  };
}

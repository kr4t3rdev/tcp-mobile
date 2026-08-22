export interface Merma {
  mermaId: string;
  productoId: string;
  cantidad: number;
  motivo: string;
  descripcion?: string | null;
  createdAt: string;
  updatedAt: string;
  producto?: { id: string; nombre: string; codigoInterno?: string | null };
}

export interface MermasListResult {
  items: Merma[];
  total: number;
}

export interface MermasApiClient {
  list(): Promise<MermasListResult>;
  getById(id: string): Promise<Merma>;
  create(params: { productoId: string; cantidad: number; motivo: string; descripcion?: string }): Promise<Merma>;
  remove(id: string): Promise<void>;
}

export function createMermasApiClient(baseUrl: string, getToken: () => Promise<string>): MermasApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers },
    });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }

  return {
    async list() { const data = await request<{ items?: Merma[] }>('/api/mobile/mermas'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Merma>(`/api/mobile/mermas/${id}`); },
    async create(params) { return request<Merma>('/api/mobile/mermas', { method: 'POST', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/mermas/${id}`, { method: 'DELETE' }); },
  };
}

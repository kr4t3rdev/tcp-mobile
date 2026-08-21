export interface Usuario {
  usuarioId: string;
  nombre: string;
  email: string;
  role: string;
  estado: 'ACTIVO' | 'INACTIVO' | 'SUSPENDIDO';
  ultimoAcceso?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsuariosResult { items: Usuario[]; total: number; }

export interface UsuariosApiClient {
  list(): Promise<UsuariosResult>;
  getById(id: string): Promise<Usuario>;
  create(params: { nombre: string; email: string; role: string }): Promise<Usuario>;
  update(id: string, params: { role?: string; estado?: string }): Promise<Usuario>;
  remove(id: string): Promise<void>;
}

export function createUsuariosApiClient(baseUrl: string, getToken: () => Promise<string>): UsuariosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Usuario[] }>('/api/mobile/users'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Usuario>(`/api/mobile/users/${id}`); },
    async create(params) { return request<Usuario>('/api/mobile/users', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Usuario>(`/api/mobile/users/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/users/${id}`, { method: 'DELETE' }); },
  };
}

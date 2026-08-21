export interface Empleado {
  empleadoId: string;
  nombre: string;
  apellido: string;
  cedula?: string;
  cargo?: string;
  salario?: number;
  telefono?: string;
  email?: string;
  fechaIngreso?: string;
  estado: 'ACTIVO' | 'INACTIVO' | 'VACACIONES' | 'SUSPENDIDO';
  createdAt: string;
  updatedAt: string;
}

export interface EmpleadosResult { items: Empleado[]; total: number; }

export interface EmpleadosApiClient {
  list(): Promise<EmpleadosResult>;
  getById(id: string): Promise<Empleado>;
  create(params: { nombre: string; apellido: string; cedula?: string; cargo?: string; salario?: number }): Promise<Empleado>;
  update(id: string, params: { nombre?: string; cargo?: string; salario?: number; estado?: string }): Promise<Empleado>;
  remove(id: string): Promise<void>;
}

export function createEmpleadosApiClient(baseUrl: string, getToken: () => Promise<string>): EmpleadosApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list() { const data = await request<{ items?: Empleado[] }>('/api/mobile/employees'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Empleado>(`/api/mobile/employees/${id}`); },
    async create(params) { return request<Empleado>('/api/mobile/employees', { method: 'POST', body: JSON.stringify(params) }); },
    async update(id, params) { return request<Empleado>(`/api/mobile/employees/${id}`, { method: 'PUT', body: JSON.stringify(params) }); },
    async remove(id) { await request(`/api/mobile/employees/${id}`, { method: 'DELETE' }); },
  };
}

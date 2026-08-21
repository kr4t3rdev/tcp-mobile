export interface Asistencia {
  asistenciaId: string;
  empleadoId: string;
  empleadoNombre?: string;
  fecha: string;
  horaEntrada: string;
  horaSalida?: string | null;
  horasTrabajadas?: number;
  estado: 'PRESENTE' | 'TARDE' | 'AUSENTE' | 'PERMISO';
  observaciones?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AsistenciaResult { items: Asistencia[]; total: number; }

export interface AsistenciaApiClient {
  list(params?: { empleadoId?: string; fecha?: string }): Promise<AsistenciaResult>;
  getById(id: string): Promise<Asistencia>;
  registerEntrada(params: { empleadoId: string; fecha: string; horaEntrada: string }): Promise<Asistencia>;
  registerSalida(id: string, params: { horaSalida: string }): Promise<Asistencia>;
}

export function createAsistenciaApiClient(baseUrl: string, getToken: () => Promise<string>): AsistenciaApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list(params) { const data = await request<{ items?: Asistencia[] }>('/api/mobile/attendance'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<Asistencia>(`/api/mobile/attendance/${id}`); },
    async registerEntrada(params) { return request<Asistencia>('/api/mobile/attendance/check-in', { method: 'POST', body: JSON.stringify(params) }); },
    async registerSalida(id, params) { return request<Asistencia>(`/api/mobile/attendance/${id}/check-out`, { method: 'POST', body: JSON.stringify(params) }); },
  };
}

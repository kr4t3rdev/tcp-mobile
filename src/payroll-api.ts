export interface NominaItem {
  nominaId: string;
  empleadoId: string;
  empleadoNombre?: string;
  periodo: string;
  salarioBase: number;
  bonificaciones?: number;
  deducciones?: number;
  neto: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA';
  fechaPago?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NominaResult { items: NominaItem[]; total: number; }

export interface NominaApiClient {
  list(params?: { empleadoId?: string; periodo?: string }): Promise<NominaResult>;
  getById(id: string): Promise<NominaItem>;
  generate(params: { periodo: string; empleadoIds?: string[] }): Promise<NominaItem[]>;
  markPaid(id: string, params: { fechaPago: string }): Promise<NominaItem>;
}

export function createNominaApiClient(baseUrl: string, getToken: () => Promise<string>): NominaApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async list(params) { const data = await request<{ items?: NominaItem[] }>('/api/mobile/payroll'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async getById(id) { return request<NominaItem>(`/api/mobile/payroll/${id}`); },
    async generate(params) { return request<NominaItem[]>('/api/mobile/payroll/generate', { method: 'POST', body: JSON.stringify(params) }); },
    async markPaid(id, params) { return request<NominaItem>(`/api/mobile/payroll/${id}/pay`, { method: 'POST', body: JSON.stringify(params) }); },
  };
}

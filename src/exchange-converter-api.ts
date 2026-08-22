export interface Moneda {
  monedaId: string;
  codigo: string;
  nombre: string;
  simbolo: string;
  tasaCambio: number;
  esPrincipal: boolean;
  estado: 'ACTIVA' | 'INACTIVA';
  createdAt: string;
  updatedAt: string;
}

export interface MonedasResult { items: Moneda[]; total: number; }

export interface ExchangeConverterApiClient {
  listMonedas(): Promise<MonedasResult>;
  convertir(params: { monto: number; origen: string; destino: string }): Promise<{ resultado: number; tasa: number }>;
  getTasas(): Promise<{ monedaId: string; tasa: number }[]>;
}

export function createExchangeConverterApiClient(baseUrl: string, getToken: () => Promise<string>): ExchangeConverterApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async listMonedas() { const data = await request<{ items?: Moneda[] }>('/api/mobile/exchange/currencies'); return { items: data.items ?? [], total: (data.items ?? []).length }; },
    async convertir(params) { return request('/api/mobile/exchange/convert', { method: 'POST', body: JSON.stringify(params) }); },
    async getTasas() { return request('/api/mobile/exchange/rates'); },
  };
}

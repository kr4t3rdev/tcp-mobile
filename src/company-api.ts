export interface MiEmpresa {
  empresaId: string;
  nombre: string;
  razonSocial?: string;
  rfc?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  logo?: string;
  monedaPrincipal?: string;
  timezone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MiEmpresaApiClient {
  get(): Promise<MiEmpresa>;
  update(params: { nombre?: string; razonSocial?: string; rfc?: string; direccion?: string; telefono?: string; email?: string; monedaPrincipal?: string }): Promise<MiEmpresa>;
}

export function createMiEmpresaApiClient(baseUrl: string, getToken: () => Promise<string>): MiEmpresaApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options?.headers } });
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json() as Promise<T>;
  }
  return {
    async get() { return request<MiEmpresa>('/api/mobile/company'); },
    async update(params) { return request<MiEmpresa>('/api/mobile/company', { method: 'PUT', body: JSON.stringify(params) }); },
  };
}

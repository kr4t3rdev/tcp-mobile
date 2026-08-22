export interface Unit {
  unitId: string;
  nombre: string;
  abreviatura: string;
  descripcion?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface UnitsListResult {
  items: Unit[];
  total: number;
}

export interface UnitsApiClient {
  list(): Promise<UnitsListResult>;
  getById(id: string): Promise<Unit>;
  create(params: { nombre: string; abreviatura: string; descripcion?: string }): Promise<Unit>;
  update(id: string, params: { nombre?: string; abreviatura?: string; descripcion?: string | null }): Promise<Unit>;
  remove(id: string): Promise<void>;
}

export function createUnitsApiClient(baseUrl: string, getToken: () => Promise<string>): UnitsApiClient {
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = await getToken();
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options?.headers,
      },
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  return {
    async list(): Promise<UnitsListResult> {
      const data = await request<{ items?: Unit[] }>('/api/mobile/units');
      return { items: data.items ?? [], total: (data.items ?? []).length };
    },

    async getById(id: string): Promise<Unit> {
      return request<Unit>(`/api/mobile/units/${id}`);
    },

    async create(params): Promise<Unit> {
      return request<Unit>('/api/mobile/units', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    },

    async update(id: string, params): Promise<Unit> {
      return request<Unit>(`/api/mobile/units/${id}`, {
        method: 'PUT',
        body: JSON.stringify(params),
      });
    },

    async remove(id: string): Promise<void> {
      await request(`/api/mobile/units/${id}`, { method: 'DELETE' });
    },
  };
}

export interface Category {
  categoryId: string;
  nombre: string;
  descripcion?: string | null;
  color?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriesListResult {
  items: Category[];
  total: number;
}

export interface CategoriesApiClient {
  list(): Promise<CategoriesListResult>;
  getById(id: string): Promise<Category>;
  create(params: { nombre: string; descripcion?: string; color?: string }): Promise<Category>;
  update(id: string, params: { nombre?: string; descripcion?: string | null; color?: string | null }): Promise<Category>;
  remove(id: string): Promise<void>;
}

export function createCategoriesApiClient(baseUrl: string, getToken: () => Promise<string>): CategoriesApiClient {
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
    async list(): Promise<CategoriesListResult> {
      const data = await request<{ items?: Category[] }>('/api/mobile/categories');
      return { items: data.items ?? [], total: (data.items ?? []).length };
    },

    async getById(id: string): Promise<Category> {
      return request<Category>(`/api/mobile/categories/${id}`);
    },

    async create(params): Promise<Category> {
      return request<Category>('/api/mobile/categories', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    },

    async update(id: string, params): Promise<Category> {
      return request<Category>(`/api/mobile/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(params),
      });
    },

    async remove(id: string): Promise<void> {
      await request(`/api/mobile/categories/${id}`, { method: 'DELETE' });
    },
  };
}

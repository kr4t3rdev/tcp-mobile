export type EstadoTransferencia = 'PENDIENTE' | 'EN_TRANSITO' | 'COMPLETADA' | 'CANCELADA' | 'PARCIAL';

export interface Transferencia {
  transferenciaId: string;
  productoId: string;
  cantidad: number;
  descripcion?: string | null;
  origenId?: string | null;
  destinoId?: string | null;
  puntoDeVentaOrigenId?: string | null;
  puntoDeVentaDestinoId?: string | null;
  estado: EstadoTransferencia;
  numeroTransferencia?: string | null;
  tipoTransferencia: string;
  createdAt: string;
  updatedAt: string;
  producto?: {
    id: string;
    nombre: string;
    codigoInterno?: string | null;
  };
  origen?: {
    almacenId?: string;
    nombre: string;
  };
  destino?: {
    almacenId?: string;
    nombre: string;
  };
}

export interface TransfersListResult {
  items: Transferencia[];
  total: number;
}

export interface TransfersApiClient {
  list(): Promise<TransfersListResult>;
  getById(id: string): Promise<Transferencia>;
  create(params: {
    productoId: string;
    cantidad: number;
    origenId?: string;
    destinoId?: string;
    tipoTransferencia: string;
    descripcion?: string;
  }): Promise<Transferencia>;
  update(id: string, params: {
    estado?: EstadoTransferencia;
    descripcion?: string;
  }): Promise<Transferencia>;
  remove(id: string): Promise<void>;
}

export function createTransfersApiClient(baseUrl: string, getToken: () => Promise<string>): TransfersApiClient {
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
    async list(): Promise<TransfersListResult> {
      const data = await request<{ items?: Transferencia[] }>('/api/mobile/transfers');
      return { items: data.items ?? [], total: (data.items ?? []).length };
    },

    async getById(id: string): Promise<Transferencia> {
      return request<Transferencia>(`/api/mobile/transfers/${id}`);
    },

    async create(params): Promise<Transferencia> {
      return request<Transferencia>('/api/mobile/transfers', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    },

    async update(id: string, params): Promise<Transferencia> {
      return request<Transferencia>(`/api/mobile/transfers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(params),
      });
    },

    async remove(id: string): Promise<void> {
      await request(`/api/mobile/transfers/${id}`, { method: 'DELETE' });
    },
  };
}

import type { Cliente } from '../sdks/mobile-v1/typescript/src/models/Cliente';
import type { ClientsApiClient } from './clients-api';

export interface ClientSurface {
  clients: Cliente[];
  totalClients: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export async function loadClientSurface(api: ClientsApiClient): Promise<{
  clients: Cliente[];
  totalClients: number;
}> {
  const [clientsResult] = await Promise.allSettled([
    api.list(),
  ]);

  const clients = clientsResult.status === 'fulfilled'
    ? (clientsResult.value.items ?? [])
    : [];

  return {
    clients,
    totalClients: clients.length,
  };
}

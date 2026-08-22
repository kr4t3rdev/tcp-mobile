import type { Client } from '../sdks/mobile-v1/typescript/src/models/Client';
import type { ClientsApiClient } from './clients-api';

export interface ClientSurface {
  clients: Client[];
  totalClients: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export async function loadClientSurface(api: ClientsApiClient): Promise<{
  clients: Client[];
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

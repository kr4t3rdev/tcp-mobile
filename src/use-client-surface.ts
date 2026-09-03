import { useState, useEffect, useCallback } from 'react';
import type { Cliente } from '../sdks/mobile-v1/typescript/src/models/Cliente';
import type { ClientsApiClient } from './clients-api';
import { loadClientSurface } from './client-surface';

export function useClientSurface(api: ClientsApiClient) {
  const [clients, setClients] = useState<Cliente[]>([]);
  const [totalClients, setTotalClients] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await loadClientSurface(api);
        if (!cancelled) {
          setClients(result.clients);
          setTotalClients(result.totalClients);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [api, refreshKey]);

  return { clients, totalClients, isLoading, error, refetch };
}

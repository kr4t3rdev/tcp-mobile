import { useCallback, useEffect, useState } from 'react';
import type { ProvidersApiClient } from './providers-api';
import type { ProviderSurface } from './provider-surface';
import { loadProviderSurface } from './provider-surface';

export function useProviderSurface(api: ProvidersApiClient) {
  const [surface, setSurface] = useState<ProviderSurface>({
    providers: [],
    totalProviders: 0,
    withContact: 0,
    withContract: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadProviderSurface(api);
      setSurface(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError : new Error('Error de conexion'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  return { surface, loading, error, refetch: load };
}

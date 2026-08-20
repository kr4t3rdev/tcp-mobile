import { useCallback, useEffect, useState } from 'react';
import type { WarehousesApiClient } from './warehouses-api';
import type { WarehouseSurface } from './warehouse-surface';
import { loadWarehouseSurface } from './warehouse-surface';

export function useWarehouseSurface(api: WarehousesApiClient) {
  const [surface, setSurface] = useState<WarehouseSurface>({
    warehouses: [],
    totalWarehouses: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadWarehouseSurface(api);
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

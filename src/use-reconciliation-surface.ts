import { useCallback, useEffect, useState } from 'react';
import type { ReconciliationApiClient } from './reconciliation-api';

interface ReconciliationSurfaceData {
  sales: Awaited<ReturnType<ReconciliationApiClient['listSales']>>;
  services: Awaited<ReturnType<ReconciliationApiClient['listServices']>>;
  expenses: Awaited<ReturnType<ReconciliationApiClient['listExpenses']>>;
  stats: Awaited<ReturnType<ReconciliationApiClient['getStats']>>;
}

interface ReconciliationSurfaceState {
  data: ReconciliationSurfaceData | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads sales, services, expenses, and summary through existing reconciliation routes.
 * @param {ReconciliationApiClient} api - Authenticated reconciliation adapter.
 * @returns {ReconciliationSurfaceState & { retry: () => void }} Reconciliation state and retry action.
 */
export function useReconciliationSurface(
  api: ReconciliationApiClient,
): ReconciliationSurfaceState & { retry: () => void } {
  const [state, setState] = useState<ReconciliationSurfaceState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.all([api.listSales(), api.listServices(), api.listExpenses(), api.getStats()])
      .then(([sales, services, expenses, stats]) => {
        if (active) setState({ data: { sales, services, expenses, stats }, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ data: null, error: error instanceof Error ? error : new Error('Reconciliation request failed'), loading: false });
        }
      });

    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}

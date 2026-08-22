import { useCallback, useEffect, useState } from 'react';
import type { AccountingAdvancesApiClient } from './accounting-advances-api';

interface AdvancesState {
  data: Awaited<ReturnType<AccountingAdvancesApiClient['listAdvances']>> | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads existing advances through the mobile accounting contract.
 * @param {AccountingAdvancesApiClient} api - Authenticated advances adapter.
 * @returns {AdvancesState & { retry: () => void }} Advances state and retry action.
 */
export function useAdvancesSurface(api: AccountingAdvancesApiClient): AdvancesState & { retry: () => void } {
  const [state, setState] = useState<AdvancesState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    api.listAdvances()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) setState({ data: null, error: error instanceof Error ? error : new Error('Advances request failed'), loading: false });
      });

    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}

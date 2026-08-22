import { useCallback, useEffect, useState } from 'react';
import type { ReceivablesPayablesApiClient } from './receivables-payables-api';

interface ReceivablesPayablesData {
  receivables: Awaited<ReturnType<ReceivablesPayablesApiClient['listAccountsReceivable']>>;
  payables: Awaited<ReturnType<ReceivablesPayablesApiClient['listAccountsPayable']>>;
  metrics: Awaited<ReturnType<ReceivablesPayablesApiClient['getAccountsReceivableMetrics']>>;
}

interface ReceivablesPayablesState {
  data: ReceivablesPayablesData | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads accounts receivable, accounts payable, and existing receivable metrics.
 * @param {ReceivablesPayablesApiClient} api - Authenticated accounts adapter.
 * @returns {ReceivablesPayablesState & { retry: () => void }} Accounts state and retry action.
 */
export function useReceivablesPayablesSurface(
  api: ReceivablesPayablesApiClient,
): ReceivablesPayablesState & { retry: () => void } {
  const [state, setState] = useState<ReceivablesPayablesState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.all([
      api.listAccountsReceivable(),
      api.listAccountsPayable(),
      api.getAccountsReceivableMetrics(),
    ])
      .then(([receivables, payables, metrics]) => {
        if (active) setState({ data: { receivables, payables, metrics }, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ data: null, error: error instanceof Error ? error : new Error('Accounts request failed'), loading: false });
        }
      });

    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}

import { useCallback, useEffect, useState } from 'react';
import type { CashFinancingApiClient } from './cash-financing-api';

interface LoansDebtsData {
  loans: Awaited<ReturnType<CashFinancingApiClient['listCashLoans']>>;
  debts: Awaited<ReturnType<CashFinancingApiClient['listCashDebts']>>;
  loanStats: Awaited<ReturnType<CashFinancingApiClient['getCashLoansStats']>>;
  debtStats: Awaited<ReturnType<CashFinancingApiClient['getCashDebtsStats']>>;
}

interface LoansDebtsState {
  data: LoansDebtsData | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads existing cash-loan and cash-debt lists with their statistics.
 * @param {CashFinancingApiClient} api - Authenticated financing adapter.
 * @returns {LoansDebtsState & { retry: () => void }} Financing state and retry action.
 */
export function useLoansDebtsSurface(api: CashFinancingApiClient): LoansDebtsState & { retry: () => void } {
  const [state, setState] = useState<LoansDebtsState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.all([
      api.listCashLoans(),
      api.listCashDebts(),
      api.getCashLoansStats(),
      api.getCashDebtsStats(),
    ])
      .then(([loans, debts, loanStats, debtStats]) => {
        if (active) setState({ data: { loans, debts, loanStats, debtStats }, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) setState({ data: null, error: error instanceof Error ? error : new Error('Financing request failed'), loading: false });
      });

    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}

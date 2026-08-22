import { useCallback, useEffect, useState } from 'react';
import type { GetAccountingBankAccountsResponse } from '../sdks/mobile-v1/typescript/src/models/GetAccountingBankAccountsResponse';
import type { AccountingApiClient } from './accounting-api';

interface BankingSurfaceState {
  data: GetAccountingBankAccountsResponse | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads bank accounts through the existing mobile accounting contract.
 * @param {AccountingApiClient} api - Authenticated banking adapter.
 * @returns {BankingSurfaceState & { retry: () => void }} Banking state and retry action.
 */
export function useBankingSurface(api: AccountingApiClient): BankingSurfaceState & { retry: () => void } {
  const [state, setState] = useState<BankingSurfaceState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    api.listBankAccounts()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ data: null, error: error instanceof Error ? error : new Error('Banking request failed'), loading: false });
        }
      });

    return () => { active = false; };
  }, [api, retryKey]);

  return { ...state, retry };
}

import { useCallback, useEffect, useState } from 'react';
import type { CapitalApiClient } from './capital-api';
import type { ExchangeApiClient } from './exchange-api';
import type { AccountingLogsApiClient } from './accounting-logs-api';
import type { PaymentTypesApiClient } from './payment-types-api';

interface ConfigurationData {
  currencies: Awaited<ReturnType<ExchangeApiClient['listCurrencies']>>;
  rates: Awaited<ReturnType<ExchangeApiClient['listRates']>>;
  paymentTypes: Awaited<ReturnType<PaymentTypesApiClient['listPaymentTypes']>>;
  capital: Awaited<ReturnType<CapitalApiClient['listCapitalInjections']>>;
  logs: Awaited<ReturnType<AccountingLogsApiClient['listLogs']>>;
}

interface ConfigurationState {
  data: ConfigurationData | null;
  error: Error | null;
  loading: boolean;
}

/**
 * @description Loads existing accounting configuration and audit reads.
 * @param {ConfigurationSurfaceProps} clients - Existing authenticated accounting clients.
 * @returns {ConfigurationState & { retry: () => void }} Configuration state and retry action.
 */
export function useConfigurationSurface(clients: ConfigurationSurfaceProps): ConfigurationState & { retry: () => void } {
  const [state, setState] = useState<ConfigurationState>({ data: null, error: null, loading: true });
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.all([
      clients.exchange.listCurrencies(),
      clients.exchange.listRates(),
      clients.paymentTypes.listPaymentTypes(),
      clients.capital.listCapitalInjections(),
      clients.logs.listLogs(),
    ])
      .then(([currencies, rates, paymentTypes, capital, logs]) => {
        if (active) setState({ data: { currencies, rates, paymentTypes, capital, logs }, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (active) setState({ data: null, error: error instanceof Error ? error : new Error('Configuration request failed'), loading: false });
      });

    return () => { active = false; };
  }, [clients, retryKey]);

  return { ...state, retry };
}

export interface ConfigurationSurfaceProps {
  exchange: ExchangeApiClient;
  paymentTypes: PaymentTypesApiClient;
  capital: CapitalApiClient;
  logs: AccountingLogsApiClient;
}

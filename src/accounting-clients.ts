import {
  createGeneratedAccountingApi,
  type AccountingApiClient,
} from './accounting-api';
import {
  createGeneratedAccountingAdvancesApi,
  type AccountingAdvancesApiClient,
} from './accounting-advances-api';
import {
  createGeneratedAccountingLogsApi,
  type AccountingLogsApiClient,
} from './accounting-logs-api';
import { createGeneratedCapitalApi, type CapitalApiClient } from './capital-api';
import {
  createGeneratedCashFinancingApi,
  type CashFinancingApiClient,
} from './cash-financing-api';
import { createGeneratedExchangeApi, type ExchangeApiClient } from './exchange-api';
import {
  createGeneratedPaymentTypesApi,
  type PaymentTypesApiClient,
} from './payment-types-api';
import {
  createGeneratedReceivablesPayablesApi,
  type ReceivablesPayablesApiClient,
} from './receivables-payables-api';
import {
  createGeneratedReconciliationApi,
  type ReconciliationApiClient,
} from './reconciliation-api';
import {
  createAccountingReportsApi,
  type AccountingReportsApiClient,
} from './accounting-reports-api';

export interface AccountingClients {
  banking: AccountingApiClient;
  reconciliation: ReconciliationApiClient;
  receivablesPayables: ReceivablesPayablesApiClient;
  cashFinancing: CashFinancingApiClient;
  advances: AccountingAdvancesApiClient;
  capital: CapitalApiClient;
  exchange: ExchangeApiClient;
  paymentTypes: PaymentTypesApiClient;
  logs: AccountingLogsApiClient;
  reports: AccountingReportsApiClient;
}

/**
 * @description Creates the authenticated accounting clients consumed by mobile surfaces.
 * @param {string} baseUrl - API base URL.
 * @param {() => string | null} getAccessToken - Access-token provider.
 * @param {() => Promise<void>} onUnauthorized - Session-expiration callback.
 * @returns {AccountingClients} Existing accounting adapters grouped by domain.
 */
export function createAccountingClients(
  baseUrl: string,
  getAccessToken: () => string | null,
  onUnauthorized: () => Promise<void>,
): AccountingClients {
  return {
    banking: createGeneratedAccountingApi(baseUrl, getAccessToken, undefined, onUnauthorized),
    reconciliation: createGeneratedReconciliationApi(
      baseUrl,
      getAccessToken,
      undefined,
      onUnauthorized,
    ),
    receivablesPayables: createGeneratedReceivablesPayablesApi(
      baseUrl,
      getAccessToken,
      undefined,
      onUnauthorized,
    ),
    cashFinancing: createGeneratedCashFinancingApi(
      baseUrl,
      getAccessToken,
      undefined,
      onUnauthorized,
    ),
    advances: createGeneratedAccountingAdvancesApi(
      baseUrl,
      getAccessToken,
      undefined,
      onUnauthorized,
    ),
    capital: createGeneratedCapitalApi(baseUrl, getAccessToken, undefined, onUnauthorized),
    exchange: createGeneratedExchangeApi(baseUrl, getAccessToken, undefined, onUnauthorized),
    paymentTypes: createGeneratedPaymentTypesApi(
      baseUrl,
      getAccessToken,
      undefined,
      onUnauthorized,
    ),
    logs: createGeneratedAccountingLogsApi(baseUrl, getAccessToken, undefined, onUnauthorized),
    reports: createAccountingReportsApi({ baseUrl, getAccessToken, onUnauthorized }),
  };
}

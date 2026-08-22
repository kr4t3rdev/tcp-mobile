import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedReceivablesPayablesApi, type ReceivablesPayablesApiClient } from './receivables-payables-api';

export interface CxPItem {
  cuentaPorPagarId: string;
  numeroFactura?: string;
  montoDeuda: number;
  montoPagado: number;
  saldoPendiente?: number;
  moneda?: string;
  estado?: string;
  fechaVencimiento?: string | null;
}

export interface CxPResult { items: CxPItem[]; total: number; }

export interface CuentasXPagarApiClient {
  list(): Promise<CxPResult>;
}

/**
 * @description Creates the AP client bound to the real mobile accounting payable routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {CuentasXPagarApiClient} Payables backed by /api/mobile/v1/accounting/accounts-payable.
 */
export function createCuentasXPagarApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchAPI,
): CuentasXPagarApiClient {
  const api: ReceivablesPayablesApiClient = createGeneratedReceivablesPayablesApi(baseUrl, () => getToken(), fetchApi);

  return {
    async list() {
      const response = await api.listAccountsPayable();
      const items = response.items ?? [];
      return { items, total: items.length };
    },
  };
}

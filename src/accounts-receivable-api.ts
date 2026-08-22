import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedReceivablesPayablesApi, type ReceivablesPayablesApiClient } from './receivables-payables-api';

export interface CxCItem {
  id: string;
  clienteNombre?: string;
  montoDeuda: number;
  montoPagado: number;
  saldoPendiente?: number;
  moneda?: string;
  estado?: string;
  fechaVencimiento?: string | null;
}

export interface CxCResult { items: CxCItem[]; total: number; }

export interface CuentasXCobrarApiClient {
  list(): Promise<CxCResult>;
}

/**
 * @description Creates the AR client bound to the real mobile accounting receivable routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {CuentasXCobrarApiClient} Receivables backed by /api/mobile/v1/accounting/accounts-receivable.
 */
export function createCuentasXCobrarApiClient(
  baseUrl: string,
  getToken: () => Promise<string>,
  fetchApi?: FetchAPI,
): CuentasXCobrarApiClient {
  const api: ReceivablesPayablesApiClient = createGeneratedReceivablesPayablesApi(baseUrl, () => getToken(), fetchApi);

  return {
    async list() {
      const response = await api.listAccountsReceivable();
      const items = response.items ?? [];
      return { items, total: items.length };
    },
  };
}

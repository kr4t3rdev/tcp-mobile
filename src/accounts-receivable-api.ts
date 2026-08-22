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

function mapCxC(raw: Record<string, unknown>): CxCItem {
  return {
    id: (raw.id ?? raw.cuentaPorCobrarId) as string,
    clienteNombre: raw.clienteNombre as string | undefined,
    montoDeuda: (raw.montoDeuda as number | undefined) ?? 0,
    montoPagado: (raw.montoPagado as number | undefined) ?? 0,
    saldoPendiente: raw.saldoPendiente as number | undefined,
    moneda: raw.moneda as string | undefined,
    estado: raw.estado as string | undefined,
    fechaVencimiento: raw.fechaVencimiento as string | null | undefined,
  };
}

/**
 * @description Creates the AR client bound to the real mobile accounting receivable routes.
 * @param {string} baseUrl - API origin.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {CuentasXCobrarApiClient} Receivables backed by /api/mobile/v1/accounting/accounts-receivable.
 */
export function createCuentasXCobrarApiClient(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
): CuentasXCobrarApiClient {
  const api: ReceivablesPayablesApiClient = createGeneratedReceivablesPayablesApi(baseUrl, getAccessToken, fetchApi);

  return {
    async list() {
      const response = await api.listAccountsReceivable();
      const items = (response.items ?? []).map((raw) => mapCxC(raw as unknown as Record<string, unknown>));
      return { items, total: items.length };
    },
  };
}

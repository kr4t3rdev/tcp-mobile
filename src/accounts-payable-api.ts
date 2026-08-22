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

function mapCxP(raw: Record<string, unknown>): CxPItem {
  return {
    cuentaPorPagarId: (raw.cuentaPorPagarId ?? raw.id) as string,
    numeroFactura: raw.numeroFactura as string | undefined,
    montoDeuda: (raw.montoDeuda as number | undefined) ?? 0,
    montoPagado: (raw.montoPagado as number | undefined) ?? 0,
    saldoPendiente: raw.saldoPendiente as number | undefined,
    moneda: raw.moneda as string | undefined,
    estado: raw.estado as string | undefined,
    fechaVencimiento: raw.fechaVencimiento as string | null | undefined,
  };
}

/**
 * @description Creates the AP client bound to the real mobile accounting payable routes.
 * @param {string} baseUrl - API origin.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {CuentasXPagarApiClient} Payables backed by /api/mobile/v1/accounting/accounts-payable.
 */
export function createCuentasXPagarApiClient(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
): CuentasXPagarApiClient {
  const api: ReceivablesPayablesApiClient = createGeneratedReceivablesPayablesApi(baseUrl, getAccessToken, fetchApi);

  return {
    async list() {
      const response = await api.listAccountsPayable();
      const items = (response.items ?? []).map((raw) => mapCxP(raw as unknown as Record<string, unknown>));
      return { items, total: items.length };
    },
  };
}

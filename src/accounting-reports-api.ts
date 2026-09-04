import { Configuration, type FetchAPI } from '../sdks/mobile-v1/typescript/src';
import { AccountingReportsApi } from '../sdks/mobile-v1/typescript/src/apis';
import type {
  GetAccountingReportsSummaryResponse,
  GetAccountingReportsMovementsResponse,
  GetAccountingReportsExchangeResponse,
  GetAccountingReportsOverdueInvoicesResponse,
  GetAccountingReportsExchangeImpactResponse,
  GetAccountingReportsTransfersResponse,
} from '../sdks/mobile-v1/typescript/src';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

interface Args {
  baseUrl: string;
  getAccessToken: () => string | null;
  onUnauthorized?: UnauthorizedHandler;
  fetchApi?: FetchAPI;
}

/**
 * @description Typed views of the accounting reports the backend exposes for mobile.
 */
export interface AccountingReportsApiClient {
  summary(args?: { fechaInicio?: string; fechaFin?: string; cuentaId?: string; moneda?: string }): Promise<GetAccountingReportsSummaryResponse>;
  movements(args?: { fechaInicio?: string; fechaFin?: string; cuentaId?: string; moneda?: string; page?: number; limit?: number; tipoMovimiento?: string }): Promise<GetAccountingReportsMovementsResponse>;
  exchange(args?: { fechaInicio?: string; fechaFin?: string; monedaOrigen?: string; monedaDestino?: string }): Promise<GetAccountingReportsExchangeResponse>;
  overdueInvoices(): Promise<GetAccountingReportsOverdueInvoicesResponse>;
  exchangeImpact(args?: { fechaInicio?: string; fechaFin?: string; monedaBase?: string }): Promise<GetAccountingReportsExchangeImpactResponse>;
  transfers(args?: { fechaInicio?: string; fechaFin?: string; cuentaOrigenId?: string; cuentaDestinoId?: string; moneda?: string; page?: number; limit?: number }): Promise<GetAccountingReportsTransfersResponse>;
}

/**
 * @description Creates the accounting reports client (Summary, Movements, Exchange, Overdue, Exchange impact, Transfers).
 * @param {Args} args - Base URL, token getter and optional unauthorized handler.
 * @returns {AccountingReportsApiClient} Accounting-reports adapter.
 */
export function createAccountingReportsApi({ baseUrl, getAccessToken, onUnauthorized, fetchApi }: Args): AccountingReportsApiClient {
  const config = new Configuration({ basePath: normalizeBasePath(baseUrl), fetchApi });
  const api = new AccountingReportsApi(config);
  const toDate = (v?: string) => (v ? new Date(v) : undefined);
  const empty = (v?: string) => v ?? undefined;

  return {
    summary(args = {}) {
      return api.mobileGetAccountingReportsSummary({
        fechaInicio: toDate(args.fechaInicio),
        fechaFin: toDate(args.fechaFin),
        cuentaId: empty(args.cuentaId),
        moneda: empty(args.moneda),
      });
    },
    movements(args = {}) {
      return api.mobileGetAccountingReportsMovements({
        fechaInicio: toDate(args.fechaInicio),
        fechaFin: toDate(args.fechaFin),
        cuentaId: empty(args.cuentaId),
        moneda: empty(args.moneda),
        page: args.page,
        limit: args.limit,
        tipoMovimiento: args.tipoMovimiento,
      });
    },
    exchange(args = {}) {
      return api.mobileGetAccountingReportsExchange({
        fechaInicio: toDate(args.fechaInicio),
        fechaFin: toDate(args.fechaFin),
        monedaOrigen: empty(args.monedaOrigen),
        monedaDestino: empty(args.monedaDestino),
      });
    },
    overdueInvoices() {
      return api.mobileGetAccountingReportsOverdueInvoices({});
    },
    exchangeImpact(args = {}) {
      return api.mobileGetAccountingReportsExchangeImpact({
        fechaInicio: toDate(args.fechaInicio),
        fechaFin: toDate(args.fechaFin),
        monedaBase: empty(args.monedaBase),
      });
    },
    transfers(args = {}) {
      return api.mobileGetAccountingReportsTransfers({
        fechaInicio: toDate(args.fechaInicio),
        fechaFin: toDate(args.fechaFin),
        cuentaOrigenId: empty(args.cuentaOrigenId),
        cuentaDestinoId: empty(args.cuentaDestinoId),
        moneda: empty(args.moneda),
        page: args.page,
        limit: args.limit,
      });
    },
  };
}
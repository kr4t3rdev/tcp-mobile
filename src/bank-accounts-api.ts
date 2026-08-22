import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedAccountingApi, type AccountingApiClient } from './accounting-api';

export interface CuentaBancaria {
  cuentaBancariaId: string;
  banco: string;
  numero: string;
  tipo: string;
  moneda?: string;
  saldo: number;
  estado?: string;
}

export interface CuentasBancariasResult { items: CuentaBancaria[]; total: number; }

export interface CuentasBancariasApiClient {
  list(): Promise<CuentasBancariasResult>;
  getById(id: string): Promise<CuentaBancaria>;
}

type RawAccount = Record<string, unknown>;

function mapCuenta(raw: RawAccount): CuentaBancaria {
  const isActive = raw.isActive as boolean | undefined;
  return {
    cuentaBancariaId: (raw.cuentaId ?? raw.cuentaBancariaId) as string,
    banco: (raw.nombreBanco ?? raw.banco) as string,
    numero: (raw.numeroCuenta ?? raw.numero) as string,
    tipo: (raw.tipoCuenta ?? raw.tipo) as string,
    moneda: raw.moneda as string | undefined,
    saldo: (raw.saldo as number | undefined) ?? 0,
    estado: isActive === undefined ? (raw.estado as string | undefined) : isActive ? 'ACTIVA' : 'INACTIVA',
  };
}

/**
 * @description Creates the bank-accounts client bound to the real mobile accounting banking routes.
 * @param {string} baseUrl - API origin.
 * @param {() => Promise<string>} getToken - Bearer token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {CuentasBancariasApiClient} Bank account operations backed by /api/mobile/v1/accounting/bank-accounts.
 */
export function createCuentasBancariasApiClient(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
): CuentasBancariasApiClient {
  const api: AccountingApiClient = createGeneratedAccountingApi(baseUrl, getAccessToken, fetchApi);

  return {
    async list() {
      const response = await api.listBankAccounts();
      const items = (response.items ?? []).map((raw) => mapCuenta(raw as RawAccount));
      return { items, total: items.length };
    },
    async getById(id) {
      return mapCuenta((await api.getBankAccount(id)) as RawAccount);
    },
  };
}

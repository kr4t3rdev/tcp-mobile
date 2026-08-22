import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type { AccountingAdvancesPostRequest } from '../sdks/mobile-v1/typescript/src/models/AccountingAdvancesPostRequest';
import { createGeneratedAccountingAdvancesApi, type AccountingAdvancesApiClient } from './accounting-advances-api';

export interface Anticipo {
  anticipoId: string;
  tipo?: string;
  clienteId?: string;
  monto: number;
  saldoDisponible?: number;
  moneda?: string;
  estado?: string;
}

export interface AnticiposResult { items: Anticipo[]; total: number; }

export interface AnticiposApiClient {
  list(): Promise<AnticiposResult>;
  getById(id: string): Promise<Anticipo>;
  create(params: { clienteId: string; monto: number; descripcion?: string }): Promise<Anticipo>;
}

type RawAdvance = Record<string, unknown>;

function mapAnticipo(raw: RawAdvance): Anticipo {
  return {
    ...(raw as object),
    anticipoId: (raw.anticipoId ?? raw.advanceId) as string,
    monto: (raw.montoOriginal ?? raw.monto) as number,
  } as Anticipo;
}

/**
 * @description Adapts an existing accounting advances client to the Anticipos surface contract.
 * @param {AccountingAdvancesApiClient} api - Raw SDK-backed advances client.
 * @returns {AnticiposApiClient} Normalized client mapping {anticipos}/{anticipo} envelopes.
 */
export function anticiposFromAccountingClient(api: AccountingAdvancesApiClient): AnticiposApiClient {
  return {
    async list() {
      const response = await api.listAdvances();
      const raw = response.anticipos ?? [];
      const items = raw.map((item) => mapAnticipo(item as RawAdvance));
      return { items, total: items.length };
    },
    async getById(id) {
      const response = (await api.getAdvance(id)) as { anticipo?: RawAccount };
      return mapAnticipo((response.anticipo ?? response) as RawAccount);
    },
    async create(params) {
      const body: AccountingAdvancesPostRequest = {
        tipo: 'PAGO',
        contratoId: params.clienteId,
        clienteId: params.clienteId,
        monto: params.monto,
        moneda: 'CUP',
        referenciaExterna: params.descripcion,
      };
      const response = (await api.createAdvance(body)) as { anticipo?: RawAccount };
      return mapAnticipo((response.anticipo ?? response) as RawAccount);
    },
  };
}

type RawAccount = Record<string, unknown>;

/**
 * @description Creates the advances client bound to the real mobile accounting advance routes.
 * @param {string} baseUrl - API origin.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @returns {AnticiposApiClient} Advances backed by /api/mobile/v1/accounting/advances.
 */
export function createAnticiposApiClient(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
): AnticiposApiClient {
  return anticiposFromAccountingClient(
    createGeneratedAccountingAdvancesApi(baseUrl, getAccessToken, fetchApi),
  );
}

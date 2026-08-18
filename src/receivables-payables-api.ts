import {
  AccountingReceivablesAndPayablesApi,
  Configuration,
  type GetAccountingAccountsPayableResponse,
  type GetAccountingAccountsReceivableMetricsResponse,
  type GetAccountingAccountsReceivableResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type {
  MobileGetAccountingAccountsPayableRequest,
  MobileGetAccountingAccountsReceivableRequest,
} from '../sdks/mobile-v1/typescript/src/apis/AccountingReceivablesAndPayablesApi';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface ReceivablesPayablesApiClient {
  listAccountsPayable(
    params?: MobileGetAccountingAccountsPayableRequest,
  ): Promise<GetAccountingAccountsPayableResponse>;
  listAccountsReceivable(
    params?: MobileGetAccountingAccountsReceivableRequest,
  ): Promise<GetAccountingAccountsReceivableResponse>;
  getAccountsReceivableMetrics(): Promise<GetAccountingAccountsReceivableMetricsResponse>;
}

/**
 * @description Creates the generated mobile client for existing receivables and payables reads.
 * @param {string} baseUrl - API origin or base path.
 * @param {() => string | null} getAccessToken - Access-token provider.
 * @param {FetchAPI} [fetchApi] - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} [onUnauthorized] - Optional session cleanup callback.
 * @returns {ReceivablesPayablesApiClient} Client exposing the existing accounting read contract.
 */
export function createGeneratedReceivablesPayablesApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): ReceivablesPayablesApiClient {
  const api = new AccountingReceivablesAndPayablesApi(
    new Configuration({
      basePath: normalizeBasePath(baseUrl),
      accessToken: () => getAccessToken() ?? '',
      fetchApi,
    }),
  );

  const safelyCall = async <T>(request: () => Promise<T>): Promise<T> => {
    try {
      return await request();
    } catch (error) {
      if (isUnauthorizedResponse(error)) {
        await onUnauthorized?.();
      }
      throw error;
    }
  };

  return {
    listAccountsPayable: (params = {}) =>
      safelyCall(() => api.mobileGetAccountingAccountsPayable(params)),
    listAccountsReceivable: (params = {}) =>
      safelyCall(() => api.mobileGetAccountingAccountsReceivable(params)),
    getAccountsReceivableMetrics: () =>
      safelyCall(() => api.mobileGetAccountingAccountsReceivableMetrics()),
  };
}

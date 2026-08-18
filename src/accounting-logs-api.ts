import {
  AccountingConfigurationApi,
  Configuration,
  type GetAccountingLogsResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type { MobileGetAccountingLogsRequest } from '../sdks/mobile-v1/typescript/src/apis/AccountingConfigurationApi';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface AccountingLogsApiClient {
  listLogs(params?: MobileGetAccountingLogsRequest): Promise<GetAccountingLogsResponse>;
}

/**
 * @description Creates an authenticated adapter for the existing accounting audit-log route.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {AccountingLogsApiClient} Accounting audit-log read operations.
 */
export function createGeneratedAccountingLogsApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): AccountingLogsApiClient {
  const configurationApi = new AccountingConfigurationApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  const safelyCall = async <T>(request: () => Promise<T>): Promise<T> => {
    try {
      return await request();
    } catch (error) {
      if (isUnauthorizedResponse(error)) await onUnauthorized?.();
      throw error;
    }
  };

  return {
    listLogs: (params = {}) => safelyCall(() => configurationApi.mobileGetAccountingLogs(params)),
  };
}

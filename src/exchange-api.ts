import {
  AccountingConfigurationApi,
  Configuration,
  type GetAccountingExchangeMonedasResponse,
  type GetAccountingExchangeTasasResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface ExchangeApiClient {
  listCurrencies(): Promise<GetAccountingExchangeMonedasResponse>;
  listRates(): Promise<GetAccountingExchangeTasasResponse>;
}

/**
 * @description Creates an authenticated adapter for existing currency and exchange-rate routes.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {ExchangeApiClient} Currency and exchange-rate read operations.
 */
export function createGeneratedExchangeApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): ExchangeApiClient {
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
    listCurrencies: () => safelyCall(() => configurationApi.mobileGetAccountingExchangeMonedas()),
    listRates: () => safelyCall(() => configurationApi.mobileGetAccountingExchangeTasas()),
  };
}

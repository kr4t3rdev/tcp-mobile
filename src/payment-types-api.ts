import {
  AccountingConfigurationApi,
  Configuration,
  type DeleteAccountingPaymentTypesIdResponse,
  type GetAccountingPaymentTypesAvailableAccountsResponse,
  type GetAccountingPaymentTypesIdResponse,
  type GetAccountingPaymentTypesResponse,
  type PaymentTypeUpdateRequest,
  type PutAccountingPaymentTypesIdResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type {
  MobileGetAccountingPaymentTypesAvailableAccountsRequest,
  MobileGetAccountingPaymentTypesRequest,
} from '../sdks/mobile-v1/typescript/src/apis/AccountingConfigurationApi';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface PaymentTypesApiClient {
  listPaymentTypes(params?: MobileGetAccountingPaymentTypesRequest): Promise<GetAccountingPaymentTypesResponse>;
  listAvailableAccounts(params?: MobileGetAccountingPaymentTypesAvailableAccountsRequest): Promise<GetAccountingPaymentTypesAvailableAccountsResponse>;
  getPaymentType(id: string): Promise<GetAccountingPaymentTypesIdResponse>;
  updatePaymentType(id: string, input: PaymentTypeUpdateRequest): Promise<PutAccountingPaymentTypesIdResponse>;
  deletePaymentType(id: string): Promise<DeleteAccountingPaymentTypesIdResponse>;
}

/**
 * @description Creates an authenticated adapter for existing payment-type configuration routes.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {PaymentTypesApiClient} Payment-type configuration operations.
 */
export function createGeneratedPaymentTypesApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): PaymentTypesApiClient {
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
    listPaymentTypes: (params = {}) => safelyCall(() => configurationApi.mobileGetAccountingPaymentTypes(params)),
    listAvailableAccounts: (params = {}) => safelyCall(() => configurationApi.mobileGetAccountingPaymentTypesAvailableAccounts(params)),
    getPaymentType: (id) => safelyCall(() => configurationApi.mobileGetAccountingPaymentTypesById({ id })),
    updatePaymentType: (id, input) => safelyCall(() => configurationApi.mobilePutAccountingPaymentTypesById({
      id,
      paymentTypeUpdateRequest: input,
    })),
    deletePaymentType: (id) => safelyCall(() => configurationApi.mobileDeleteAccountingPaymentTypesById({ id })),
  };
}

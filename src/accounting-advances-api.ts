import {
  AccountingAdvancesApi,
  Configuration,
  type AccountingAdvancesIdEjecutarPostRequest,
  type AccountingAdvancesIdPutRequest,
  type AccountingAdvancesIdRevertirPostRequest,
  type AccountingAdvancesPostRequest,
  type DeleteAccountingAdvancesIdResponse,
  type GetAccountingAdvancesAvailableResponse,
  type GetAccountingAdvancesIdResponse,
  type GetAccountingAdvancesResponse,
  type PostAccountingAdvancesIdEjecutarResponse,
  type PostAccountingAdvancesIdRevertirResponse,
  type PostAccountingAdvancesResponse,
  type PutAccountingAdvancesIdResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type { MobileGetAccountingAdvancesAvailableRequest } from '../sdks/mobile-v1/typescript/src/apis/AccountingAdvancesApi';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface AccountingAdvancesApiClient {
  listAdvances(): Promise<GetAccountingAdvancesResponse>;
  listAvailableAdvances(params?: MobileGetAccountingAdvancesAvailableRequest): Promise<GetAccountingAdvancesAvailableResponse>;
  getAdvance(id: string): Promise<GetAccountingAdvancesIdResponse>;
  createAdvance(input: AccountingAdvancesPostRequest): Promise<PostAccountingAdvancesResponse>;
  executeAdvance(id: string, input: AccountingAdvancesIdEjecutarPostRequest): Promise<PostAccountingAdvancesIdEjecutarResponse>;
  reverseAdvance(id: string, input: AccountingAdvancesIdRevertirPostRequest): Promise<PostAccountingAdvancesIdRevertirResponse>;
  updateAdvance(id: string, input: AccountingAdvancesIdPutRequest): Promise<PutAccountingAdvancesIdResponse>;
  deleteAdvance(id: string): Promise<DeleteAccountingAdvancesIdResponse>;
}

/**
 * @description Creates an authenticated adapter for existing accounting advance workflows.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {AccountingAdvancesApiClient} Advance operations backed by the existing contract.
 */
export function createGeneratedAccountingAdvancesApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): AccountingAdvancesApiClient {
  const advancesApi = new AccountingAdvancesApi(new Configuration({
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
    listAdvances: () => safelyCall(() => advancesApi.mobileGetAccountingAdvances()),
    listAvailableAdvances: (params = {}) => safelyCall(() => advancesApi.mobileGetAccountingAdvancesAvailable(params)),
    getAdvance: (id) => safelyCall(() => advancesApi.mobileGetAccountingAdvancesById({ id })),
    createAdvance: (input) => safelyCall(() => advancesApi.mobilePostAccountingAdvances({
      accountingAdvancesPostRequest: input,
    })),
    executeAdvance: (id, input) => safelyCall(() => advancesApi.mobilePostAccountingAdvancesByIdEjecutar({
      id,
      accountingAdvancesIdEjecutarPostRequest: input,
    })),
    reverseAdvance: (id, input) => safelyCall(() => advancesApi.mobilePostAccountingAdvancesByIdRevertir({
      id,
      accountingAdvancesIdRevertirPostRequest: input,
    })),
    updateAdvance: (id, input) => safelyCall(() => advancesApi.mobilePutAccountingAdvancesById({
      id,
      accountingAdvancesIdPutRequest: input,
    })),
    deleteAdvance: (id) => safelyCall(() => advancesApi.mobileDeleteAccountingAdvancesById({ id })),
  };
}

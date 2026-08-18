import {
  AccountingCashFinancingApi,
  Configuration,
  type CashDebtCreateRequest,
  type CashLoanCreateRequest,
  type CashOperationUpdateRequest,
  type CashPaymentRequest,
  type GetAccountingCashDebtsIdResponse,
  type GetAccountingCashDebtsResponse,
  type GetAccountingCashDebtsStatsResponse,
  type GetAccountingCashLoansIdHistoryResponse,
  type GetAccountingCashLoansIdResponse,
  type GetAccountingCashLoansResponse,
  type GetAccountingCashLoansStatsResponse,
  type PostAccountingCashDebtsIdPaymentsResponse,
  type PostAccountingCashDebtsResponse,
  type PostAccountingCashLoansIdPaymentsResponse,
  type PostAccountingCashLoansResponse,
  type PutAccountingCashDebtsIdResponse,
  type PutAccountingCashLoansIdResponse,
} from '../sdks/mobile-v1/typescript/src';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import type {
  MobileGetAccountingCashDebtsRequest,
  MobileGetAccountingCashLoansRequest,
} from '../sdks/mobile-v1/typescript/src/apis/AccountingCashFinancingApi';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';
import { normalizeBasePath } from './sdk-client';

export interface CashFinancingApiClient {
  listCashDebts(params?: MobileGetAccountingCashDebtsRequest): Promise<GetAccountingCashDebtsResponse>;
  getCashDebt(id: string): Promise<GetAccountingCashDebtsIdResponse>;
  getCashDebtsStats(): Promise<GetAccountingCashDebtsStatsResponse>;
  createCashDebt(input: CashDebtCreateRequest): Promise<PostAccountingCashDebtsResponse>;
  registerCashDebtPayment(id: string, input: CashPaymentRequest): Promise<PostAccountingCashDebtsIdPaymentsResponse>;
  updateCashDebt(id: string, input: CashOperationUpdateRequest): Promise<PutAccountingCashDebtsIdResponse>;
  listCashLoans(params?: MobileGetAccountingCashLoansRequest): Promise<GetAccountingCashLoansResponse>;
  getCashLoan(id: string): Promise<GetAccountingCashLoansIdResponse>;
  getCashLoansStats(): Promise<GetAccountingCashLoansStatsResponse>;
  getCashLoanHistory(id: string): Promise<GetAccountingCashLoansIdHistoryResponse>;
  downloadCashLoanReceipt(id: string): Promise<Blob>;
  createCashLoan(input: CashLoanCreateRequest): Promise<PostAccountingCashLoansResponse>;
  registerCashLoanPayment(id: string, input: CashPaymentRequest): Promise<PostAccountingCashLoansIdPaymentsResponse>;
  updateCashLoan(id: string, input: CashOperationUpdateRequest): Promise<PutAccountingCashLoansIdResponse>;
}

/**
 * @description Creates an authenticated adapter for existing cash loans and debts routes.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform clients.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {CashFinancingApiClient} Cash financing operations backed by the existing contract.
 */
export function createGeneratedCashFinancingApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): CashFinancingApiClient {
  const cashApi = new AccountingCashFinancingApi(new Configuration({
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
    listCashDebts: (params = {}) => safelyCall(() => cashApi.mobileGetAccountingCashDebts(params)),
    getCashDebt: (id) => safelyCall(() => cashApi.mobileGetAccountingCashDebtsById({ id })),
    getCashDebtsStats: () => safelyCall(() => cashApi.mobileGetAccountingCashDebtsStats()),
    createCashDebt: (input) => safelyCall(() => cashApi.mobilePostAccountingCashDebts({
      cashDebtCreateRequest: input,
    })),
    registerCashDebtPayment: (id, input) => safelyCall(() => cashApi.mobilePostAccountingCashDebtsByIdPayments({
      id,
      cashPaymentRequest: input,
    })),
    updateCashDebt: (id, input) => safelyCall(() => cashApi.mobilePutAccountingCashDebtsById({
      id,
      cashOperationUpdateRequest: input,
    })),
    listCashLoans: (params = {}) => safelyCall(() => cashApi.mobileGetAccountingCashLoans(params)),
    getCashLoan: (id) => safelyCall(() => cashApi.mobileGetAccountingCashLoansById({ id })),
    getCashLoansStats: () => safelyCall(() => cashApi.mobileGetAccountingCashLoansStats()),
    getCashLoanHistory: (id) => safelyCall(() => cashApi.mobileGetAccountingCashLoansByIdNestedHistory({ id })),
    downloadCashLoanReceipt: (id) => safelyCall(() => cashApi.mobileGetAccountingCashLoansByIdComprobante({ id })),
    createCashLoan: (input) => safelyCall(() => cashApi.mobilePostAccountingCashLoans({
      cashLoanCreateRequest: input,
    })),
    registerCashLoanPayment: (id, input) => safelyCall(() => cashApi.mobilePostAccountingCashLoansByIdPayments({
      id,
      cashPaymentRequest: input,
    })),
    updateCashLoan: (id, input) => safelyCall(() => cashApi.mobilePutAccountingCashLoansById({
      id,
      cashOperationUpdateRequest: input,
    })),
  };
}

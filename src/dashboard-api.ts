import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { DashboardApi } from '../sdks/mobile-v1/typescript/src/apis/DashboardApi';
import type { GetDashboardStatsResponse } from '../sdks/mobile-v1/typescript/src/models/GetDashboardStatsResponse';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export interface DashboardStats {
  ventas: { total: number; hoy: number; mes: number };
  productos: { total: number; stockBajo: number };
  clientes: { total: number; nuevos: number };
  movimientos: { entradas: number; salidas: number };
}

export interface DashboardApiClient {
  getStats(params?: { ubicacionId?: string; tipoUbicacion?: 'almacen' | 'punto_venta' }): Promise<GetDashboardStatsResponse>;
}

/**
 * @description Creates a typed dashboard adapter backed by the generated mobile SDK.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform adapters.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {DashboardApiClient} Authenticated dashboard operations.
 */
export function createGeneratedDashboardApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): DashboardApiClient {
  const dashboardApi = new DashboardApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    getStats: (params = {}) => dashboardApi.mobileGetDashboardStats(params).catch((error) => {
      if (isUnauthorizedResponse(error)) void onUnauthorized?.();
      throw error;
    }),
  };
}

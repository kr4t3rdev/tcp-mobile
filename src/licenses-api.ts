import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { AdminApi } from '../sdks/mobile-v1/typescript/src/apis/AdminApi';
import type { AdminLicenseItem } from '../sdks/mobile-v1/typescript/src/models/AdminLicenseItem';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export interface Licencia {
  licenciaId: string;
  tenantId: string;
  tenantNombre?: string;
  planId: string;
  planNombre?: string;
  estado: 'ACTIVA' | 'SUSPENDIDA' | 'VENCIDA' | 'REVOCADA';
  fechaInicio: string;
  fechaFin: string;
  usuariosMax: number;
  usuariosActivos: number;
  createdAt: string;
  updatedAt: string;
}

export interface LicenciasResult { items: Licencia[]; total: number; }

export interface LicenciasApiClient {
  list(): Promise<LicenciasResult>;
}

function mapLicencia(raw: AdminLicenseItem): Licencia {
  return {
    licenciaId: raw.tenantLicenseId,
    tenantId: raw.tenantId ?? '',
    planId: raw.planId ?? '',
    estado: raw.activa ? 'ACTIVA' : 'SUSPENDIDA',
    fechaInicio: toISODateString(raw.inicio),
    fechaFin: toISODateString(raw.expiracion),
    usuariosMax: raw.maxUsuarios ?? 0,
    usuariosActivos: 0,
    createdAt: '',
    updatedAt: '',
  };
}

/**
 * @description Normalizes a generated date-time value to an ISO string.
 * @param {Date | string | null | undefined} value - Generated model date.
 * @returns {string} ISO string or empty string.
 */
function toISODateString(value: Date | string | null | undefined): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  return value ?? '';
}

/**
 * @description Creates the licenses client bound to the real mobile admin license routes.
 * @param {string} baseUrl - API origin.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {LicenciasApiClient} Licenses backed by /api/mobile/v1/admin/licenses.
 */
export function createGeneratedLicensesApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): LicenciasApiClient {
  const api = new AdminApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    async list() {
      try {
        const response = await api.mobileGetAdminLicenses();
        const items = (response.licencias ?? []).map(mapLicencia);
        return { items, total: response.total ?? items.length };
      } catch (error) {
        if (isUnauthorizedResponse(error)) await onUnauthorized?.();
        throw error;
      }
    },
  };
}

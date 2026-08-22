import { Configuration } from '../sdks/mobile-v1/typescript/src/runtime';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { AdminApi } from '../sdks/mobile-v1/typescript/src/apis/AdminApi';
import type { AdminUserItem } from '../sdks/mobile-v1/typescript/src/models/AdminUserItem';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export interface Usuario {
  usuarioId: string;
  nombre: string;
  email: string;
  role: string;
  estado: 'ACTIVO' | 'INACTIVO' | 'SUSPENDIDO';
  ultimoAcceso?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsuariosResult { items: Usuario[]; total: number; }

export interface UsuariosApiClient {
  list(): Promise<UsuariosResult>;
}

function mapUsuario(raw: AdminUserItem): Usuario {
  return {
    usuarioId: raw.userId,
    nombre: raw.name,
    email: raw.email,
    role: raw.role,
    estado: raw.lockedUntil ? 'SUSPENDIDO' : raw.isActive ? 'ACTIVO' : 'INACTIVO',
    ultimoAcceso: undefined,
    createdAt: (raw.createdAt as unknown as string) ?? '',
    updatedAt: '',
  };
}

/**
 * @description Creates the users client bound to the real mobile admin user routes.
 * @param {string} baseUrl - API origin.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional injectable fetch for tests.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {UsuariosApiClient} Users backed by /api/mobile/v1/admin/users.
 */
export function createGeneratedUsersApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): UsuariosApiClient {
  const api = new AdminApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  return {
    async list() {
      try {
        const response = await api.mobileGetAdminUsers();
        const items = (response.users ?? []).map(mapUsuario);
        return { items, total: response.total ?? items.length };
      } catch (error) {
        if (isUnauthorizedResponse(error)) await onUnauthorized?.();
        throw error;
      }
    },
  };
}

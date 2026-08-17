import type {
  AdminHealthResponse,
  AdminTenantItem,
  GetAdminLicenseStatsResponse,
  GetAdminUsersResponse,
  PendingMembershipItem,
} from '../sdks/mobile-v1/typescript/src';
import type { AdminApiClient } from './admin-api';

export interface AdminSurfaceData {
  health: AdminHealthResponse | null;
  licenseStats: GetAdminLicenseStatsResponse | null;
  users: GetAdminUsersResponse | null;
  tenants: AdminTenantItem[] | null;
  pendingMemberships: PendingMembershipItem[] | null;
}

export interface AdminSurfaceErrors {
  health: Error | null;
  licenseStats: Error | null;
  users: Error | null;
  tenants: Error | null;
  pendingMemberships: Error | null;
}

export interface AdminSurfaceResult {
  data: AdminSurfaceData;
  errors: AdminSurfaceErrors;
}

/**
 * @description Loads the independent global administration sections without discarding successes.
 * @param {AdminApiClient} api - Typed admin API adapter.
 * @returns {Promise<AdminSurfaceResult>} Section data and section-level errors.
 */
export async function loadAdminSurface(api: AdminApiClient): Promise<AdminSurfaceResult> {
  const requests = [
    api.health(),
    api.licenseStats(),
    api.users({ limit: 50 }),
    api.tenants(),
    api.pendingMemberships(),
  ] as const;
  const settled = await Promise.allSettled(requests);

  return {
    data: {
      health: settled[0].status === 'fulfilled' ? settled[0].value : null,
      licenseStats: settled[1].status === 'fulfilled' ? settled[1].value : null,
      users: settled[2].status === 'fulfilled' ? settled[2].value : null,
      tenants: settled[3].status === 'fulfilled' ? settled[3].value : null,
      pendingMemberships: settled[4].status === 'fulfilled' ? settled[4].value : null,
    },
    errors: {
      health: toError(settled[0]),
      licenseStats: toError(settled[1]),
      users: toError(settled[2]),
      tenants: toError(settled[3]),
      pendingMemberships: toError(settled[4]),
    },
  };
}

/**
 * @description Converts a rejected promise result into a display-safe Error instance.
 * @param {PromiseSettledResult<unknown>} result - Settled request result.
 * @returns {Error | null} Error or null for a successful request.
 */
function toError(result: PromiseSettledResult<unknown>): Error | null {
  if (result.status === 'fulfilled') return null;
  return result.reason instanceof Error ? result.reason : new Error('Error de conexión');
}

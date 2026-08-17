import {
  AdminApi,
  Configuration,
  type AdminHealthResponse,
  type AdminTenantItem,
  type ApproveAdminMembershipRequest,
  type GetAdminLicenseStatsResponse,
  type GetAdminLicensesResponse,
  type GetAdminUsersResponse,
  type PendingMembershipItem,
  type PostAdminMembershipsApproveResponse,
  type PostAdminMembershipsRejectResponse,
  type PostAdminUsersLockResponse,
} from '../sdks/mobile-v1/typescript/src';
import type {
  MobileApproveAdminMembershipRequest,
  MobileGetAdminLicensesRequest,
  MobileGetAdminUsersRequest,
  MobileLockAdminUserRequest,
  MobileRejectAdminMembershipRequest,
  MobileUnlockAdminUserRequest,
} from '../sdks/mobile-v1/typescript/src/apis/AdminApi';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { normalizeBasePath } from './sdk-client';
import { isUnauthorizedResponse, type UnauthorizedHandler } from './business-api';

export interface AdminApiClient {
  health(): Promise<AdminHealthResponse>;
  users(params?: MobileGetAdminUsersRequest): Promise<GetAdminUsersResponse>;
  lock(userId: string): Promise<PostAdminUsersLockResponse>;
  unlock(userId: string): Promise<PostAdminUsersLockResponse>;
  tenants(): Promise<AdminTenantItem[]>;
  licenses(params?: MobileGetAdminLicensesRequest): Promise<GetAdminLicensesResponse>;
  licenseStats(): Promise<GetAdminLicenseStatsResponse>;
  pendingMemberships(): Promise<PendingMembershipItem[]>;
  approve(
    membershipId: string,
    tenantRole: NonNullable<ApproveAdminMembershipRequest['tenantRole']>,
  ): Promise<PostAdminMembershipsApproveResponse>;
  reject(membershipId: string): Promise<PostAdminMembershipsRejectResponse>;
}

/**
 * @description Creates a typed admin adapter for the mobile global administration routes.
 * @param {string} baseUrl - API origin or mobile v1 base path.
 * @param {() => string | null} getAccessToken - In-memory access-token provider.
 * @param {FetchAPI} fetchApi - Optional fetch implementation for tests or platform adapters.
 * @param {UnauthorizedHandler} onUnauthorized - Called for generated 401/403 responses.
 * @returns {AdminApiClient} Authenticated global administration operations.
 */
export function createGeneratedAdminApi(
  baseUrl: string,
  getAccessToken: () => string | null,
  fetchApi?: FetchAPI,
  onUnauthorized?: UnauthorizedHandler,
): AdminApiClient {
  const adminApi = new AdminApi(new Configuration({
    basePath: normalizeBasePath(baseUrl),
    accessToken: () => getAccessToken() ?? '',
    fetchApi,
  }));

  const safelyCall = async <T>(request: Promise<T>): Promise<T> => {
    try {
      return await request;
    } catch (error) {
      if (isUnauthorizedResponse(error)) await onUnauthorized?.();
      throw error;
    }
  };

  return {
    health: () => safelyCall(adminApi.mobileGetAdminHealth()),
    users: (params = {}) => safelyCall(adminApi.mobileGetAdminUsers(params)),
    lock: (userId) => safelyCall(adminApi.mobileLockAdminUser({
      lockAdminUserRequest: { userId },
    } satisfies MobileLockAdminUserRequest)),
    unlock: (userId) => safelyCall(adminApi.mobileUnlockAdminUser({
      unlockAdminUserRequest: { userId },
    } satisfies MobileUnlockAdminUserRequest)),
    tenants: () => safelyCall(adminApi.mobileGetAdminTenants()),
    licenses: (params = {}) => safelyCall(adminApi.mobileGetAdminLicenses(params)),
    licenseStats: () => safelyCall(adminApi.mobileGetAdminLicenseStats()),
    pendingMemberships: () => safelyCall(adminApi.mobileGetAdminPendingMemberships()),
    approve: (membershipId, tenantRole) => safelyCall(adminApi.mobileApproveAdminMembership({
      approveAdminMembershipRequest: { membershipId, tenantRole },
    } satisfies MobileApproveAdminMembershipRequest)),
    reject: (membershipId) => safelyCall(adminApi.mobileRejectAdminMembership({
      rejectAdminMembershipRequest: { membershipId },
    } satisfies MobileRejectAdminMembershipRequest)),
  };
}

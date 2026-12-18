import { describe, expect, it, vi } from 'vitest';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';
import { createGeneratedAdminApi } from './admin-api';
import { loadAdminSurface } from './admin-surface';

describe('generated admin API adapter', () => {
  it('uses the configured base URL, bearer token, and contract query params', async () => {
    const requests: Array<{ url: string; authorization: string | null }> = [];
    const fetchApi: FetchAPI = async (input, init) => {
      const url = String(input);
      requests.push({
        url,
        authorization: new Headers(init?.headers).get('Authorization'),
      });
      const path = url.split('?')[0];
      const body = path.endsWith('/admin/health')
        ? { users: { total: 10, byRole: [] }, tenants: { total: 5 }, sessions: { active: 3 }, licenses: { total: 6, active: 4, expiringSoon: 1 }, usersTrend: [], usersComparison: { current7DaysUsers: 2, previous7DaysUsers: 1 } }
        : path.endsWith('/admin/users')
          ? { users: [], total: 0 }
          : path.endsWith('/admin/licenses/stats')
            ? { total: 0, activas: 0, expiradas: 0, demos: 0, porVencer: 0, adminTest: 0 }
            : path.endsWith('/admin/licenses')
              ? { licencias: [], total: 0, page: 1, limit: 25 }
              : [];
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedAdminApi('https://example.test/', () => 'access-token', fetchApi);

    await api.health();
    await api.users({ limit: 50 });
    await api.tenants();
    await api.licenses({ page: 1, limit: 25 });
    await api.licenseStats();
    await api.pendingMemberships();

    expect(requests).toEqual([
      { url: 'https://example.test/api/mobile/v1/admin/health', authorization: 'Bearer access-token' },
      { url: 'https://example.test/api/mobile/v1/admin/users?limit=50', authorization: 'Bearer access-token' },
      { url: 'https://example.test/api/mobile/v1/admin/tenants', authorization: 'Bearer access-token' },
      { url: 'https://example.test/api/mobile/v1/admin/licenses?page=1&limit=25', authorization: 'Bearer access-token' },
      { url: 'https://example.test/api/mobile/v1/admin/licenses/stats', authorization: 'Bearer access-token' },
      { url: 'https://example.test/api/mobile/v1/admin/memberships/pending', authorization: 'Bearer access-token' },
    ]);
  });

  it('sends the locked user identifier on lock and unlock', async () => {
    const bodies: unknown[] = [];
    const fetchApi: FetchAPI = async (input, init) => {
      bodies.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify({ user: { userId: 'u-1' }, message: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedAdminApi('https://example.test', () => 'access-token', fetchApi);

    await api.lock('u-1');
    await api.unlock('u-1');

    expect(bodies).toEqual([
      { userId: 'u-1' },
      { userId: 'u-1' },
    ]);
  });

  it('sends the membership identifier and role on approve and the identifier on reject', async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    const fetchApi: FetchAPI = async (input, init) => {
      calls.push({ url: String(input), body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const api = createGeneratedAdminApi('https://example.test', () => 'access-token', fetchApi);

    await api.approve('m-1', 'manager');
    await api.reject('m-2');

    expect(calls).toEqual([
      { url: 'https://example.test/api/mobile/v1/admin/memberships/approve', body: { membershipId: 'm-1', tenantRole: 'manager' } },
      { url: 'https://example.test/api/mobile/v1/admin/memberships/reject', body: { membershipId: 'm-2' } },
    ]);
  });

  it.each([
    ['health', 401], ['health', 403], ['tenants', 401], ['tenants', 403],
    ['lock', 401], ['lock', 403], ['approve', 401], ['approve', 403],
  ])('only expires the session for generated %s %s on 401', async (endpoint, status) => {
    const unauthorized = vi.fn();
    const fetchApi: FetchAPI = async () => new Response('sensitive error body', { status });
    const api = createGeneratedAdminApi('https://example.test', () => 'secret-token', fetchApi, unauthorized);
    const request = endpoint === 'health'
      ? api.health()
      : endpoint === 'tenants'
        ? api.tenants()
        : endpoint === 'lock'
          ? api.lock('u-1')
          : api.approve('m-1', 'manager');

    await expect(request).rejects.toThrow();
    expect(unauthorized).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  });
});

describe('admin surface loading orchestration', () => {
  it('keeps successful sections when one request fails', async () => {
    const api = {
      health: vi.fn(async () => ({ users: { total: 4 }, tenants: { total: 2 }, sessions: { active: 1 }, licenses: { total: 3, active: 2, expiringSoon: 0 } })),
      licenseStats: vi.fn(async () => { throw new Error('stats unavailable'); }),
      users: vi.fn(async () => ({ users: [], total: 0 })),
      tenants: vi.fn(async () => []),
      pendingMemberships: vi.fn(async () => []),
    };

    const result = await loadAdminSurface(api as never);

    expect(result.data.health?.users.total).toBe(4);
    expect(result.data.licenseStats).toBeNull();
    expect(result.data.users?.total).toBe(0);
    expect(result.errors.licenseStats?.message).toBe('stats unavailable');
    expect(result.errors.health).toBeNull();
  });

  it('requests a bounded user list for the global panel', async () => {
    const api = {
      health: vi.fn(async () => ({ users: { total: 4 }, tenants: { total: 2 }, sessions: { active: 1 }, licenses: { total: 3, active: 2, expiringSoon: 0 } })),
      licenseStats: vi.fn(async () => ({ total: 3, activas: 2, expiradas: 0, demos: 0, porVencer: 1, adminTest: 0 })),
      users: vi.fn(async () => ({ users: [], total: 0 })),
      tenants: vi.fn(async () => []),
      pendingMemberships: vi.fn(async () => []),
    };

    await loadAdminSurface(api as never);

    expect(api.users).toHaveBeenCalledWith({ limit: 50 });
  });
});

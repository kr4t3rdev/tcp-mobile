import { describe, expect, it, beforeEach } from 'vitest';
import { createGeneratedUsersApi } from './users-api';
import { createMockFetch, type MockFetch } from './api-test-harness';
import type { FetchAPI } from '../sdks/mobile-v1/typescript/src/runtime';

describe('users-api integration', () => {
  let mockFetch: MockFetch;

  beforeEach(() => {
    mockFetch = createMockFetch();
  });

  function setup() {
    return createGeneratedUsersApi(
      'http://localhost:3000',
      () => 'test-token',
      mockFetch as unknown as FetchAPI,
    );
  }

  it('lists users from real GET /api/mobile/v1/admin/users', async () => {
    mockFetch.setDefaultResponse({
      users: [
        { userId: 'u-1', name: 'Ana', email: 'ana@test.com', role: 'OWNER', isActive: true },
        { userId: 'u-2', name: 'Luis', email: 'luis@test.com', role: 'STAFF', isActive: false },
      ],
      total: 2,
    });

    const result = await setup().list();

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(result.items[0]).toMatchObject({
      usuarioId: 'u-1',
      nombre: 'Ana',
      email: 'ana@test.com',
      role: 'OWNER',
      estado: 'ACTIVO',
    });
    expect(result.items[1].estado).toBe('INACTIVO');

    const call = mockFetch.getCalls()[0];
    expect(call.url).toBe('http://localhost:3000/api/mobile/v1/admin/users');
    expect(call.method).toBe('GET');
    expect(call.headers.Authorization).toBe('Bearer test-token');
  });
});

import { describe, expect, it } from 'vitest';
import { createGeneratedUsersApi } from './users-api';
describe('users-api', () => {
  it('creates a users API client', () => {
    const api = createGeneratedUsersApi('http://localhost:3000', () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
  });
});

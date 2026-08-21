import { describe, expect, it } from 'vitest';
import { createUsuariosApiClient } from './users-api';
describe('users-api', () => {
  it('creates a users API client', () => {
    const api = createUsuariosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createVacacionesApiClient } from './vacations-api';
describe('vacations-api', () => {
  it('creates a vacations API client', () => {
    const api = createVacacionesApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.approve).toBe('function');
    expect(typeof api.reject).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createComprasApiClient } from './purchases-api';
describe('purchases-api', () => {
  it('creates a purchases API client', () => {
    const api = createComprasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

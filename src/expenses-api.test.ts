import { describe, expect, it } from 'vitest';
import { createGastosApiClient } from './expenses-api';
describe('expenses-api', () => {
  it('creates an expenses API client', () => {
    const api = createGastosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

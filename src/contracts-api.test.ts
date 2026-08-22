import { describe, expect, it } from 'vitest';
import { createContratosApiClient } from './contracts-api';
describe('contracts-api', () => {
  it('creates a contracts API client', () => {
    const api = createContratosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

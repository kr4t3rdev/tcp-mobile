import { describe, expect, it } from 'vitest';
import { createProduccionApiClient } from './production-api';
describe('production-api', () => {
  it('creates a production API client', () => {
    const api = createProduccionApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

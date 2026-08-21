import { describe, expect, it } from 'vitest';
import { createMiEmpresaApiClient } from './company-api';
describe('company-api', () => {
  it('creates a company API client', () => {
    const api = createMiEmpresaApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.get).toBe('function');
    expect(typeof api.update).toBe('function');
  });
});

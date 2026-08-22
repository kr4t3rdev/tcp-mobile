import { describe, expect, it } from 'vitest';
import { createFacturasApiClient } from './invoicing-api';
describe('invoicing-api', () => {
  it('creates an invoicing API client', () => {
    const api = createFacturasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

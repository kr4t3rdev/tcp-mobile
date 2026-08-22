import { describe, expect, it } from 'vitest';
import { createCuentasBancariasApiClient } from './bank-accounts-api';
describe('bank-accounts-api', () => {
  it('creates a bank accounts API client', () => {
    const api = createCuentasBancariasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.getById).toBe('function');
  });
});

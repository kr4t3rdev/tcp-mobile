import { describe, expect, it } from 'vitest';
import { createCuentasXPagarApiClient } from './accounts-payable-api';
describe('accounts-payable-api', () => {
  it('creates an accounts payable API client', () => {
    const api = createCuentasXPagarApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
  });
});

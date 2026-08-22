import { describe, expect, it } from 'vitest';
import { createCuentasXCobrarApiClient } from './accounts-receivable-api';
describe('accounts-receivable-api', () => {
  it('creates an accounts receivable API client', () => {
    const api = createCuentasXCobrarApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createReferidosApiClient } from './referrals-api';
describe('referrals-api', () => {
  it('creates a referrals API client', () => {
    const api = createReferidosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.getStats).toBe('function');
    expect(typeof api.create).toBe('function');
  });
});

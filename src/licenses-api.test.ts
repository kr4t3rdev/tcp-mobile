import { describe, expect, it } from 'vitest';
import { createGeneratedLicensesApi } from './licenses-api';
describe('licenses-api', () => {
  it('creates a licenses API client', () => {
    const api = createGeneratedLicensesApi('http://localhost:3000', () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createLicenciasApiClient } from './licenses-api';
describe('licenses-api', () => {
  it('creates a licenses API client', () => {
    const api = createLicenciasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createNominaApiClient } from './payroll-api';
describe('payroll-api', () => {
  it('creates a payroll API client', () => {
    const api = createNominaApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.generate).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createEmpleadosApiClient } from './employees-api';
describe('employees-api', () => {
  it('creates an employees API client', () => {
    const api = createEmpleadosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

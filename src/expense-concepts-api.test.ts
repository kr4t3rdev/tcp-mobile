import { describe, expect, it } from 'vitest';
import { createConceptosGastoApiClient } from './expense-concepts-api';
describe('expense-concepts-api', () => {
  it('creates an expense concepts API client', () => {
    const api = createConceptosGastoApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

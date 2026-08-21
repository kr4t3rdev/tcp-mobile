import { describe, expect, it } from 'vitest';
import { createPlanesApiClient } from './plans-api';
describe('plans-api', () => {
  it('creates a plans API client', () => {
    const api = createPlanesApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

import { describe, expect, it } from 'vitest';
import { createServiciosApiClient } from './services-api';
describe('services-api', () => {
  it('creates a services API client', () => {
    const api = createServiciosApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

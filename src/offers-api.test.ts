import { describe, expect, it } from 'vitest';
import { createOfertasApiClient } from './offers-api';
describe('offers-api', () => {
  it('creates an offers API client', () => {
    const api = createOfertasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

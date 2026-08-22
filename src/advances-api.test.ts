import { describe, expect, it } from 'vitest';
import { createAnticiposApiClient } from './advances-api';
describe('advances-api', () => {
  it('creates an advances API client', () => {
    const api = createAnticiposApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
  });
});

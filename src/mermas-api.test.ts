import { describe, expect, it } from 'vitest';
import { createMermasApiClient } from './mermas-api';
describe('mermas-api', () => {
  it('creates a mermas API client', () => {
    const api = createMermasApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

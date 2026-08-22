import { describe, expect, it } from 'vitest';
import { createUnitsApiClient } from './units-api';

describe('units-api', () => {
  it('creates a units API client with required methods', () => {
    const api = createUnitsApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.getById).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

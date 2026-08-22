import { describe, expect, it } from 'vitest';
import { createTransfersApiClient } from './transfers-api';

describe('transfers-api', () => {
  it('creates a transfers API client with required methods', () => {
    const api = createTransfersApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.getById).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

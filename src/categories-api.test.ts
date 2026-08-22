import { describe, expect, it } from 'vitest';
import { createCategoriesApiClient } from './categories-api';

describe('categories-api', () => {
  it('creates a categories API client with required methods', () => {
    const api = createCategoriesApiClient('http://localhost:3000', async () => 'token');
    expect(api).toBeDefined();
    expect(typeof api.list).toBe('function');
    expect(typeof api.getById).toBe('function');
    expect(typeof api.create).toBe('function');
    expect(typeof api.update).toBe('function');
    expect(typeof api.remove).toBe('function');
  });
});

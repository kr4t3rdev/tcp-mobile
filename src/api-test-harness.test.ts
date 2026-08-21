import { describe, expect, it } from 'vitest';
import {
  createMockFetch,
  createMockTokenProvider,
  createMockUnauthorizedHandler,
  assertRequest,
} from './api-test-harness';

describe('api-test-harness', () => {
  describe('createMockFetch', () => {
    it('records fetch calls', async () => {
      const fetch = createMockFetch();
      await fetch('http://localhost:3000/api/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'test' }),
      });

      const calls = fetch.getCalls();
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe('http://localhost:3000/api/test');
      expect(calls[0].method).toBe('POST');
      expect(calls[0].body).toEqual({ name: 'test' });
    });

    it('returns configured response', async () => {
      const fetch = createMockFetch({ response: { items: [] }, status: 200 });
      const response = await fetch('http://localhost:3000/api/test');
      const body = await response.json();

      expect(body).toEqual({ items: [] });
      expect(response.status).toBe(200);
    });

    it('resets calls', async () => {
      const fetch = createMockFetch();
      await fetch('http://localhost:3000/api/test');
      expect(fetch.getCalls()).toHaveLength(1);

      fetch.reset();
      expect(fetch.getCalls()).toHaveLength(0);
    });

    it('updates default response', async () => {
      const fetch = createMockFetch();
      fetch.setDefaultResponse({ data: 'new' }, 201);

      const response = await fetch('http://localhost:3000/api/test');
      const body = await response.json();

      expect(body).toEqual({ data: 'new' });
      expect(response.status).toBe(201);
    });
  });

  describe('createMockTokenProvider', () => {
    it('returns configured token', async () => {
      const provider = createMockTokenProvider('my-token');
      const token = await provider();
      expect(token).toBe('my-token');
    });

    it('returns default token', async () => {
      const provider = createMockTokenProvider();
      const token = await provider();
      expect(token).toBe('test-token');
    });
  });

  describe('createMockUnauthorizedHandler', () => {
    it('tracks handler calls', () => {
      const { handler, getState } = createMockUnauthorizedHandler();
      expect(getState()).toBe(false);

      handler();
      expect(getState()).toBe(true);
    });
  });

  describe('assertRequest', () => {
    it('validates request details', () => {
      const calls = [
        {
          url: 'http://localhost:3000/api/test',
          method: 'POST',
          headers: { Authorization: 'Bearer token' },
          body: { name: 'test' },
        },
      ];

      assertRequest(calls, 0, {
        url: 'http://localhost:3000/api/test',
        method: 'POST',
        headers: { Authorization: 'Bearer token' },
        body: { name: 'test' },
      });
    });

    it('throws for missing call', () => {
      expect(() => assertRequest([], 0, { url: 'test' })).toThrow('No call at index 0');
    });
  });
});

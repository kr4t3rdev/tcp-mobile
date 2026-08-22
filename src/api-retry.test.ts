import { describe, expect, it, vi } from 'vitest';
import { withRetry } from './api-retry';

function httpError(status: number): Error & { status: number } {
  return Object.assign(new Error(`http-${status}`), { name: 'HttpClientError', status });
}

describe('withRetry', () => {
  it('returns the result on first success without retries', async () => {
    const fn = vi.fn(async () => 'ok');
    const sleep = vi.fn(async () => {});

    const result = await withRetry(fn, { maxAttempts: 3, baseDelayMs: 10, sleep });

    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledOnce();
    expect(sleep).not.toHaveBeenCalled();
  });

  it('retries network errors and succeeds on a later attempt', async () => {
    let attempts = 0;
    const fn = vi.fn(async () => {
      attempts += 1;
      if (attempts < 3) throw httpError(0);
      return 'recovered';
    });
    const sleep = vi.fn(async () => {});

    const result = await withRetry(fn, { maxAttempts: 3, baseDelayMs: 10, sleep });

    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it('retries server errors (5xx)', async () => {
    let attempts = 0;
    const fn = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw httpError(500);
      return 'done';
    });

    const result = await withRetry(fn, { maxAttempts: 2, baseDelayMs: 5, sleep: async () => {} });
    expect(result).toBe('done');
  });

  it('does NOT retry auth or validation errors', async () => {
    for (const status of [400, 401, 403, 404]) {
      const fn = vi.fn(async () => {
        throw httpError(status);
      });
      await expect(withRetry(fn, { maxAttempts: 3, baseDelayMs: 1, sleep: async () => {} }))
        .rejects.toMatchObject({ status });
      expect(fn).toHaveBeenCalledOnce();
    }
  });

  it('throws the last error after exhausting maxAttempts', async () => {
    const fn = vi.fn(async () => {
      throw httpError(503);
    });
    const sleep = vi.fn(async () => {});

    await expect(withRetry(fn, { maxAttempts: 3, baseDelayMs: 1, sleep }))
      .rejects.toMatchObject({ status: 503 });
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('defaults to 3 attempts and injectable-free sleep', async () => {
    const fn = vi.fn(async () => {
      throw httpError(0);
    });

    await expect(withRetry(fn)).rejects.toMatchObject({ status: 0 });
    expect(fn).toHaveBeenCalledTimes(3);
  }, 10000);

  it('waits exponentially between attempts', async () => {
    const delays: number[] = [];
    const sleep = vi.fn(async (ms: number) => { delays.push(ms); });
    const fn = vi.fn(async () => {
      throw httpError(502);
    });

    await expect(withRetry(fn, { maxAttempts: 3, baseDelayMs: 100, sleep })).rejects.toThrow();
    expect(delays).toEqual([100, 200]);
  });
});

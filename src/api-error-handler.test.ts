import { describe, expect, it } from 'vitest';
import { classifyError, shouldRetry, getRetryDelay } from './api-error-handler';

function httpError(status: number, message = 'x'): Error & { status: number } {
  return Object.assign(new Error(message), { name: 'HttpClientError', status });
}

describe('classifyError', () => {
  it('classifies network failures (status 0)', () => {
    expect(classifyError(httpError(0, 'fetch failed'))).toBe('network');
  });

  it('classifies 401 as unauthorized and 403 as forbidden', () => {
    expect(classifyError(httpError(401))).toBe('unauthorized');
    expect(classifyError(httpError(403))).toBe('forbidden');
  });

  it('classifies 4xx as validation', () => {
    expect(classifyError(httpError(400))).toBe('validation');
    expect(classifyError(httpError(404))).toBe('validation');
    expect(classifyError(httpError(422))).toBe('validation');
  });

  it('classifies 5xx as server', () => {
    expect(classifyError(httpError(500))).toBe('server');
    expect(classifyError(httpError(503))).toBe('server');
  });

  it('classifies unknown errors without numeric status', () => {
    expect(classifyError(new Error('boom'))).toBe('unknown');
    expect(classifyError('string')).toBe('unknown');
    expect(classifyError(null)).toBe('unknown');
  });
});

describe('shouldRetry', () => {
  it('retries network and server errors only', () => {
    expect(shouldRetry(httpError(0))).toBe(true);
    expect(shouldRetry(httpError(502))).toBe(true);
    expect(shouldRetry(httpError(503))).toBe(true);
  });

  it('does not retry auth, validation or unknown errors', () => {
    expect(shouldRetry(httpError(401))).toBe(false);
    expect(shouldRetry(httpError(403))).toBe(false);
    expect(shouldRetry(httpError(400))).toBe(false);
    expect(shouldRetry(httpError(404))).toBe(false);
    expect(shouldRetry(new Error('boom'))).toBe(false);
  });
});

describe('getRetryDelay', () => {
  it('grows exponentially from the base delay', () => {
    expect(getRetryDelay(0, 100)).toBe(100);
    expect(getRetryDelay(1, 100)).toBe(200);
    expect(getRetryDelay(2, 100)).toBe(400);
    expect(getRetryDelay(3, 100)).toBe(800);
  });

  it('caps at maxDelayMs', () => {
    expect(getRetryDelay(10, 100, 1000)).toBe(1000);
  });

  it('defaults to base 500ms', () => {
    expect(getRetryDelay(0)).toBe(500);
  });
});

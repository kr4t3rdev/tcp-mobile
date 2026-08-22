import { shouldRetry, getRetryDelay } from './api-error-handler';

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @description Runs an async operation retrying transient failures with exponential backoff.
 * @param {() => Promise<T>} fn - Operation to execute.
 * @param {RetryOptions} [options] - Attempts (default 3), delays and injectable sleep.
 * @returns {Promise<T>} The first successful result.
 */
export async function withRetry<T>(fn: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelayMs = 500,
    maxDelayMs = 8000,
    sleep = defaultSleep,
  } = options;

  let lastError: unknown;
  for (let attempt = 0; attempt < Math.max(1, maxAttempts); attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const isLast = attempt === maxAttempts - 1;
      if (isLast || !shouldRetry(error)) throw error;
      await sleep(getRetryDelay(attempt, baseDelayMs, maxDelayMs));
    }
  }
  throw lastError;
}

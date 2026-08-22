export type ApiErrorKind = 'network' | 'unauthorized' | 'forbidden' | 'validation' | 'server' | 'unknown';

/**
 * @description Classifies an API failure into a stable kind used by retry and UI layers.
 * @param {unknown} error - Any thrown value.
 * @returns {ApiErrorKind} Stable classification.
 */
export function classifyError(error: unknown): ApiErrorKind {
  if (!error || typeof error !== 'object') return 'unknown';
  const status = (error as { status?: unknown }).status;
  if (typeof status !== 'number') return 'unknown';
  if (status === 0) return 'network';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status >= 400 && status < 500) return 'validation';
  if (status >= 500) return 'server';
  return 'unknown';
}

/**
 * @description Decides whether a failed request is worth retrying.
 * @param {unknown} error - Any thrown value.
 * @returns {boolean} True only for transient failures (network or 5xx).
 */
export function shouldRetry(error: unknown): boolean {
  const kind = classifyError(error);
  return kind === 'network' || kind === 'server';
}

/**
 * @description Computes exponential backoff delay capped at maxDelayMs.
 * @param {number} attempt - Zero-based attempt number that just failed.
 * @param {number} [baseDelayMs=500] - Delay before the first retry.
 * @param {number} [maxDelayMs=8000] - Upper bound for any single delay.
 * @returns {number} Milliseconds to wait before the next attempt.
 */
export function getRetryDelay(attempt: number, baseDelayMs = 500, maxDelayMs = 8000): number {
  return Math.min(baseDelayMs * 2 ** Math.max(0, attempt), maxDelayMs);
}

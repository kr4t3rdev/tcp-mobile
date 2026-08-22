import { createRefreshCoordinator, type RefreshCoordinator } from './refresh-coordinator';
import { withRetry, type RetryOptions } from './api-retry';

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface HttpClientError extends Error {
  readonly name: 'HttpClientError';
  readonly status: number;
  readonly body?: unknown;
}

export interface HttpClient {
  get<T>(path: string, options?: { qs?: QueryParams }): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
  del(path: string): Promise<void>;
}

export interface HttpUnauthorizedHandler {
  (): void | Promise<void>;
}

export interface HttpClientOptions {
  baseUrl: string;
  getToken: () => Promise<string>;
  fetchApi?: typeof fetch;
  onUnauthorized?: HttpUnauthorizedHandler;
  /** Retries transient failures (network / 5xx) with exponential backoff. */
  retry?: RetryOptions;
  /** Single-flight refresh executed once on 401 before retrying the request with a fresh token. */
  refreshOnUnauthorized?: () => Promise<unknown>;
}

function buildQueryString(qs?: QueryParams): string {
  if (!qs) return '';
  const parts = Object.entries(qs)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

async function parseErrorMessage(response: Response): Promise<{ message: string; body?: unknown }> {
  try {
    const text = await response.text();
    if (!text) return { message: `HTTP ${response.status}` };
    try {
      const json = JSON.parse(text) as { error?: unknown; message?: unknown };
      const message =
        (typeof json.error === 'string' && json.error) ||
        (typeof json.message === 'string' && json.message) ||
        text;
      return { message, body: json };
    } catch {
      return { message: text };
    }
  } catch {
    return { message: `HTTP ${response.status}` };
  }
}

function createClientError(status: number, message: string, body?: unknown): HttpClientError {
  const error = Object.assign(new Error(message), {
    name: 'HttpClientError' as const,
    status,
    ...(body !== undefined ? { body } : {}),
  });
  return error as HttpClientError;
}

/**
 * @description Creates a shared authenticated HTTP client for non-SDK backend routes.
 * @param {HttpClientOptions} options - Base URL, token provider, injectable fetch,
 *        401 handler, optional retry policy and single-flight refresh-on-401.
 * @returns {HttpClient} JSON-oriented HTTP operations with typed errors.
 */
export function createHttpClient(options: HttpClientOptions): HttpClient {
  const base = options.baseUrl.replace(/\/+$/, '');
  const refreshCoordinator: RefreshCoordinator<unknown> | null = options.refreshOnUnauthorized
    ? createRefreshCoordinator({ refreshFn: options.refreshOnUnauthorized })
    : null;

  async function execute<T>(
    path: string,
    init: { method: string; body?: unknown; qs?: QueryParams },
    token: string,
    allowAuthRetry: boolean,
  ): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    let response: Response;
    const url = `${base}${path}${buildQueryString(init.qs)}`;
    try {
      response = await (options.fetchApi ?? fetch)(url, {
        method: init.method,
        headers,
        ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      });
    } catch (error) {
      throw createClientError(0, error instanceof Error ? error.message : 'Network request failed');
    }

    if (!response.ok) {
      const isUnauthorizedStatus = response.status === 401 || response.status === 403;

      // Single-flight refresh then one retry with a fresh token.
      if (isUnauthorizedStatus && allowAuthRetry && refreshCoordinator) {
        await refreshCoordinator.refresh();
        return execute<T>(
          path,
          init,
          await options.getToken(),
          false,
        );
      }

      const { message, body } = await parseErrorMessage(response);
      if (isUnauthorizedStatus) void options.onUnauthorized?.();
      throw createClientError(response.status, message, body);
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  function run<T>(fn: () => Promise<T>): Promise<T> {
    if (options.retry) return withRetry(fn, options.retry);
    return fn();
  }

  async function request<T>(
    path: string,
    init: { method: string; body?: unknown; qs?: QueryParams },
  ): Promise<T> {
    const token = await options.getToken();
    return run(() => execute<T>(path, init, token, true));
  }

  return {
    get: <T,>(path: string, opts?: { qs?: QueryParams }) => request<T>(path, { method: 'GET', qs: opts?.qs }),
    post: <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', body }),
    put: <T,>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body }),
    patch: <T,>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body }),
    del: async (path: string) => {
      await request<unknown>(path, { method: 'DELETE' });
    },
  };
}

import { createHttpClient, type HttpClient } from './http-client';
import type { RetryOptions } from './api-retry';
import type { SessionLike } from './session-http-options';

export interface AppHttpClientOptions {
  baseUrl: string;
  session: SessionLike;
  fetchApi?: typeof fetch;
  retry?: RetryOptions;
  /** Called after the local session is cleared following a failed refresh. */
  onSessionExpired?: () => void;
}

/**
 * @description Builds the app-wide authenticated HTTP client wired to the session manager.
 * @param {AppHttpClientOptions} options - Base URL, session, injectable fetch, retry policy and expiry callback.
 * @returns {HttpClient} Client with single-flight refresh-on-401 and session cleanup on final expiry.
 */
export function createAppHttpClient(options: AppHttpClientOptions): HttpClient {
  const { session, onSessionExpired, ...rest } = options;
  return createHttpClient({
    ...rest,
    getToken: async () => session.getAccessToken() ?? '',
    refreshOnUnauthorized: () => session.refresh(),
    onUnauthorized: async () => {
      await session.clearLocalSession();
      onSessionExpired?.();
    },
  });
}

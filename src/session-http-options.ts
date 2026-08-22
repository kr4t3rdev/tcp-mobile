import type { HttpUnauthorizedHandler } from './http-client';

export interface SessionLike {
  getAccessToken(): string | null;
  refresh(): Promise<unknown>;
  clearLocalSession(): Promise<void>;
}

export interface SessionHttpOptions {
  getToken: () => Promise<string>;
  onUnauthorized?: HttpUnauthorizedHandler;
  refreshOnUnauthorized?: () => Promise<unknown>;
}

export interface SessionHttpOptionsInput {
  session: SessionLike;
  includeHandlers?: boolean;
}

/**
 * @description Builds http-client options from the app session manager.
 * @param {SessionHttpOptionsInput} input - Session manager plus handler toggle.
 * @returns {SessionHttpOptions} Token provider and optional 401 handlers wired to the session.
 */
export function createSessionHttpOptions({ session, includeHandlers = true }: SessionHttpOptionsInput): SessionHttpOptions {
  const options: SessionHttpOptions = {
    getToken: async () => session.getAccessToken() ?? '',
  };

  if (includeHandlers) {
    options.onUnauthorized = () => session.clearLocalSession();
    options.refreshOnUnauthorized = () => session.refresh();
  }

  return options;
}

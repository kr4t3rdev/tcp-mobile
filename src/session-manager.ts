import type {
  AuthSession,
  AuthenticatedUser,
  RegisterResponse,
  SwitchTenantResponse,
  TokenPair,
} from '../sdks/mobile-v1/typescript/src/models';

export interface SecureSessionStorage {
  getRefreshToken(): Promise<string | null>;
  replaceRefreshToken(refreshToken: string | null): Promise<void>;
}

export interface AuthClient {
  me?(): Promise<AuthenticatedUser>;
  login(email: string, password: string): Promise<AuthSession>;
  register(name: string, email: string, password: string): Promise<RegisterResponse>;
  refresh(refreshToken: string): Promise<TokenPair>;
  switchTenant(tenantId: string, accessToken: string): Promise<SwitchTenantResponse>;
  logout(accessToken: string): Promise<void>;
}

export interface SessionLogger {
  warn(message: string): void;
}

export interface SessionManagerOptions {
  client: AuthClient;
  storage: SecureSessionStorage;
  logger?: SessionLogger;
}

export interface SessionSnapshot {
  accessToken: string;
  user: AuthenticatedUser | null;
}

export interface SessionErrorInfo {
  message: string;
  code?: string;
}

export class SessionAuthError extends Error {
  override name = 'SessionAuthError';
  readonly info: SessionErrorInfo;

  constructor(message: string, info: SessionErrorInfo, options?: { cause?: unknown }) {
    super(message, options);
    this.info = info;
  }
}

/**
 * @description Manages the mobile access-token memory and refresh-token storage boundary.
 * @param {SessionManagerOptions} options - SDK client, secure storage, and optional redacted logger.
 * @returns {SessionManager} Session lifecycle manager.
 */
export class SessionManager {
  onExpired?: () => void;
  private storageQueue = Promise.resolve();
  private generation = 0;
  private expiresAt = 0;
  private rotation?: Promise<SessionSnapshot>;
  private accessToken: string | null = null;
  private user: AuthenticatedUser | null = null;
  private readonly client: AuthClient;
  private readonly storage: SecureSessionStorage;
  private readonly logger: SessionLogger;

  constructor({ client, storage, logger = { warn: () => undefined } }: SessionManagerOptions) {
    this.client = client;
    this.storage = storage;
    this.logger = logger;
  }

  /**
   * @description Authenticates and persists only the refresh token.
   * @param {string} email - Account email.
   * @param {string} password - Account password, never persisted by this manager.
   * @returns {Promise<SessionSnapshot>} Authenticated session snapshot.
   */
  async login(email: string, password: string): Promise<SessionSnapshot> {
    const generation = ++this.generation;
    this.rotation = undefined;
    try {
      const result = await this.client.login(email, password);
      await this.commitTokens(result, generation);
      this.user = result.user;
      return this.snapshot();
    } catch (error) {
      if (generation !== this.generation) throw error;
      return this.failAuth(error, 'Login failed');
    }
  }

  /**
   * @description Registers a new account without creating a session.
   * Mirrors the web flow: the account stays inactive until email
   * verification, onboarding, and approval complete.
   * @param {string} name - Full name.
   * @param {string} email - Account email.
   * @param {string} password - Account password, never persisted by this manager.
   * @returns {Promise<RegisterResponse>} Registration result message.
   */
  async register(name: string, email: string, password: string): Promise<RegisterResponse> {
    try {
      return await this.client.register(name, email, password);
    } catch (error) {
      throw await this.sessionExpiredError(error);
    }
  }

  /**
    * @description Restores a session by rotating the persisted refresh token.
    * @returns {Promise<SessionSnapshot | null>} Restored session or null without a stored token.
    */
  async restore(): Promise<SessionSnapshot | null> {
    const generation = this.generation;
    if (!await this.storage.getRefreshToken()) return null;
    if (generation !== this.generation) return null;
    await this.refresh();
    if (this.client.me) {
      const profile = await this.client.me();
      if (generation !== this.generation) return null;
      this.user = profile;
    }
    return this.snapshot();
  }

  /**
   * @description Rotates both session tokens using the persisted refresh token.
   * @returns {Promise<SessionSnapshot>} Updated session snapshot.
   */
  async refresh(): Promise<SessionSnapshot> {
    if (this.rotation) return this.rotation;
    const operation = this.rotate(this.generation);
    this.rotation = operation;
    try {
      return await operation;
    } finally {
      if (this.rotation === operation) this.rotation = undefined;
    }
  }

  private async rotate(generation: number): Promise<SessionSnapshot> {
    const refreshToken = await this.storage.getRefreshToken();
    if (generation !== this.generation) throw new Error('Session changed');
    if (!refreshToken) throw new Error('No active session');

    try {
      const result = await this.client.refresh(refreshToken);
      await this.commitTokens(result, generation);
      return this.snapshot();
    } catch (error) {
      const status = (error as { response?: { status?: number } } | null)?.response?.status;
      if (generation !== this.generation || !status || ![400, 401].includes(status)) {
        throw error;
      }
      await this.clearSession('Session refresh failed');
      if (generation + 1 === this.generation) this.onExpired?.();
      throw await this.sessionExpiredError(error);
    }
  }

  /** Refresh before dispatch, including the first request after background suspension. */
  async validAccessToken(): Promise<string> {
    if (!this.accessToken) return '';
    if (this.rotation || Date.now() + 30_000 >= this.expiresAt) {
      return (await this.refresh()).accessToken;
    }
    return this.accessToken;
  }

  /** SDK transport: never replay a mutation under another account or tenant. */
  readonly authenticatedFetch: typeof fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    const original = headers.get('authorization');
    if (!original) return fetch(input, init);
    if (!this.accessToken || original !== `Bearer ${this.accessToken}`) {
      throw new Error('Session changed');
    }
    const generation = this.generation;
    const token = await this.validAccessToken();
    if (generation !== this.generation || !token) throw new Error('Session changed');
    headers.set('Authorization', `Bearer ${token}`);
    let response = await fetch(input, { ...init, headers });
    if (generation !== this.generation) throw new Error('Session changed');
    if (response.status === 401) {
      if (token === this.accessToken) await this.refresh();
      if (generation !== this.generation || !this.accessToken) throw new Error('Session changed');
      headers.set('Authorization', `Bearer ${this.accessToken}`);
      response = await fetch(input, { ...init, headers });
      if (generation !== this.generation) throw new Error('Session changed');
    }
    return response;
  };

  /**
   * @description Switches tenant and atomically replaces the token pair.
   * @param {string} tenantId - Target tenant identifier.
   * @returns {Promise<SwitchTenantResponse>} Token response for the selected tenant.
   */
  async switchTenant(tenantId: string): Promise<SessionSnapshot> {
    const token = await this.validAccessToken();
    if (!token) throw new Error('No active session');
    const generation = ++this.generation;
    try {
      const result = await this.client.switchTenant(tenantId, token);
      await this.commitTokens(result, generation);
      this.user = this.user
        ? { ...this.user, tenantId: result.tenantId, tenantRole: result.tenantRole }
        : null;
      return this.snapshot();
    } catch (error) {
      if (generation !== this.generation ||
          (error as { response?: { status?: number } } | null)?.response?.status !== 401) throw error;
      return this.failAuth(error, 'Tenant switch failed');
    }
  }

  /**
   * @description Revokes the remote session when possible and always clears local credentials.
   * @returns {Promise<void>} Resolves after local cleanup.
   */
  async logout(): Promise<void> {
    try {
      const token = await this.validAccessToken();
      if (token) await this.client.logout(token);
    } finally {
      await this.clearSession('Logged out');
    }
  }

  /**
   * @description Clears local credentials without calling the remote logout endpoint.
   * @returns {Promise<void>} Resolves after secure local storage is cleared.
   */
  async clearLocalSession(): Promise<void> {
    await this.clearSession('Local session cleared');
  }

  /**
   * @description Returns the in-memory access token for authorized SDK requests.
   * @returns {string | null} Access token or null when signed out.
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * @description Replaces the persistent refresh token before updating in-memory access state.
   * @param {TokenPair} pair - Rotated credentials and server-provided TTL.
   * @param {number} generation - Session that initiated the request.
   * @returns {Promise<void>} Resolves after the storage write succeeds.
   */
  private async commitTokens(pair: TokenPair, generation: number): Promise<void> {
    if (generation !== this.generation) throw new Error('Session changed');
    await this.persist(pair.refreshToken.token);
    if (generation !== this.generation) throw new Error('Session changed');
    this.expiresAt = Date.now() + pair.accessToken.expiresInSeconds * 1000;
    this.accessToken = pair.accessToken.token;
  }

  /** Serialize secure storage writes so a slow refresh cannot undo logout. */
  private persist(value: string | null): Promise<void> {
    const write = this.storageQueue.then(() => this.storage.replaceRefreshToken(value));
    this.storageQueue = write.catch(() => undefined);
    return write;
  }

  /**
   * @description Clears all locally held authentication state without logging secrets.
   * @param {string} message - Safe diagnostic message.
   * @returns {Promise<void>} Resolves after secure storage is cleared.
   */
  private async clearSession(message: string): Promise<void> {
    this.generation++;
    this.rotation = undefined;
    this.expiresAt = 0;
    this.accessToken = null;
    this.user = null;
    await this.persist(null);
    this.logger.warn(message);
  }

  /**
   * @description Creates a session snapshot without exposing secure credentials.
   * @returns {SessionSnapshot} Safe session state.
   */
  private snapshot(): SessionSnapshot {
    return { accessToken: this.accessToken as string, user: this.user };
  }

  /**
   * @description Clears local credentials and converts an authentication failure to a safe error.
   * @param {unknown} error - SDK failure retained only as the error cause.
   * @param {string} message - Safe diagnostic message.
   * @returns {Promise<never>} Never resolves because authentication failed.
   */
  private async failAuth(error: unknown, message: string): Promise<never> {
    await this.clearSession(message);
    throw await this.sessionExpiredError(error);
  }

  /**
   * @description Converts SDK failures into a stable auth error while preserving the original cause.
   * @param {unknown} error - SDK failure.
   * @returns {Promise<SessionAuthError>} Safe session-expired error with a user-facing message.
   */
  private async sessionExpiredError(error: unknown): Promise<SessionAuthError> {
    const info = await extractErrorInfo(error);
    return new SessionAuthError('Session expired', info, { cause: error });
  }
}

/**
 * @description Builds a safe user-facing message and optional server code from a failure.
 * @param {unknown} error - SDK ResponseError, network error, or unknown failure.
 * @returns {Promise<SessionErrorInfo>} User-facing message without credentials or tokens.
 */
async function extractErrorInfo(error: unknown): Promise<SessionErrorInfo> {
  if (isReadableResponseError(error)) {
    try {
      const body = (await error.response.json()) as { error?: unknown; code?: unknown };
      if (body && typeof body.error === 'string') {
        return {
          message: body.error,
          code: typeof body.code === 'string' ? body.code : undefined,
        };
      }
    } catch {
      // Ignore unreadable response bodies and fall through to a safe default.
    }
    return { message: 'No se pudo completar la solicitud. Intenta nuevamente.' };
  }
  if (error instanceof TypeError) {
    return {
      message: 'No se pudo conectar con el servidor. Verifica tu conexión e intenta nuevamente.',
    };
  }
  return { message: 'No se pudo iniciar sesión. Verifica tus datos.' };
}

/**
 * @description Checks whether a failure carries a readable fetch response body.
 * @param {unknown} error - Error under inspection.
 * @returns {boolean} True when the error exposes a JSON-readable response.
 */
function isReadableResponseError(error: unknown): error is { response: { json: () => Promise<unknown> } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { json?: unknown } }).response?.json === 'function'
  );
}

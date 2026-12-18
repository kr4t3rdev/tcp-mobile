import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createGeneratedProductsApi } from './products-api';
import type { AuthenticatedUser, AuthSession, TokenPair } from '../sdks/mobile-v1/typescript/src/models';
import { SessionAuthError, SessionManager, type AuthClient, type SecureSessionStorage } from './session-manager';

const token = (value: string) => ({ token: value, expiresInSeconds: 3600 });
const user: AuthenticatedUser = { userId: 'user-1', email: 'user@example.com' };
const session = (access: string, refresh: string): AuthSession => ({
  accessToken: token(access),
  refreshToken: token(refresh),
  user,
});
const pair = (access: string, refresh: string): TokenPair => ({
  accessToken: token(access),
  refreshToken: token(refresh),
});

class MemoryStorage implements SecureSessionStorage {
  value?: string;
  writes: string[] = [];

  async getRefreshToken(): Promise<string | null> {
    return this.value ?? null;
  }

  async replaceRefreshToken(refreshToken: string | null): Promise<void> {
    this.writes.push(refreshToken ?? '');
    this.value = refreshToken ?? undefined;
  }
}

function createClient(overrides: Partial<AuthClient> = {}): AuthClient {
  return {
    login: vi.fn(async () => session('access-1', 'refresh-1')),
    register: vi.fn(async () => ({ message: 'Revisá tu correo', success: true })),
    refresh: vi.fn(async () => pair('access-2', 'refresh-2')),
    switchTenant: vi.fn(async () => ({ ...pair('access-3', 'refresh-3'), tenantId: 'tenant-2' })),
    logout: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe('SessionManager', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it('shares a refresh across clients when 15-minute access expires', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    vi.useFakeTimers();
    try {
      vi.mocked(client.login).mockResolvedValue({
        ...session('old', 'initial'), accessToken: { token: 'old', expiresInSeconds: 900 },
      });
      await manager.login('user@example.com', 'password');
      expect(await manager.validAccessToken()).toBe('old');
      vi.advanceTimersByTime(900_000);
      expect(await Promise.all([manager.validAccessToken(), manager.validAccessToken()]))
        .toEqual(['access-2', 'access-2']);
      expect(client.refresh).toHaveBeenCalledOnce();
      expect(storage.value).toBe('refresh-2');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the refresh credential on a temporary outage', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');
    vi.mocked(client.refresh).mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(manager.refresh()).rejects.toThrow();
    expect(storage.value).toBe('refresh-1');
    expect((await manager.refresh()).accessToken).toBe('access-2');
  });

  it('retries SDK requests with a rotated bearer exactly once and preserves forbidden errors', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');
    const sent: Array<string | null> = [];
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      sent.push(new Headers(init.headers).get('authorization'));
      return new Response('{}', { status: sent.length === 1 ? 401 : 403 });
    });
    try {
      const expired = vi.fn();
      const api = createGeneratedProductsApi(
        'https://example.test', () => manager.getAccessToken(), manager.authenticatedFetch, expired,
      );
      await expect(api.list()).rejects.toMatchObject({ response: { status: 403 } });
      expect(sent).toEqual(['Bearer access-1', 'Bearer access-2']);
      expect(expired).not.toHaveBeenCalled();
      expect(client.refresh).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not restore credentials when logout races a refresh', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');
    let finish!: (value: TokenPair) => void;
    const deferred = new Promise<TokenPair>(resolve => { finish = resolve; });
    vi.mocked(client.refresh).mockReturnValue(deferred);
    const pending = manager.refresh();
    await Promise.resolve();
    await manager.clearLocalSession();
    finish(pair('late', 'late-refresh'));
    await expect(pending).rejects.toThrow();
    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
  });

  it('logs in without persisting the password and keeps access token in memory', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });

    const snapshot = await manager.login('user@example.com', 'not-persisted');

    expect(storage.value).toBe('refresh-1');
    expect(storage.writes).toEqual(['refresh-1']);
    expect(manager.getAccessToken()).toBe('access-1');
    expect(storage.value).not.toContain('not-persisted');
    expect(snapshot).not.toHaveProperty('refreshToken');
    expect(JSON.stringify(snapshot)).not.toContain('refresh-1');
  });

  it('clears an active session after a failed login without logging tokens', async () => {
    const logs: string[] = [];
    const client = createClient({
      login: vi.fn()
        .mockResolvedValueOnce(session('access-1', 'refresh-1'))
        .mockRejectedValueOnce(new Error('invalid credentials')),
    });
    const manager = new SessionManager({
      client,
      storage,
      logger: { warn: (message) => logs.push(message) },
    });

    await manager.login('user@example.com', 'password');
    await expect(manager.login('user@example.com', 'wrong-password')).rejects.toThrow('Session expired');

    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
    expect(storage.writes).toEqual(['refresh-1', '']);
    expect(JSON.stringify(logs)).not.toContain('access-1');
    expect(JSON.stringify(logs)).not.toContain('refresh-1');
  });

  it('registers without creating a session or persisting credentials', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });

    const result = await manager.register('Ana Pérez', 'ana@example.com', 'secreta123');

    expect(result).toEqual({ message: 'Revisá tu correo', success: true });
    expect(client.register).toHaveBeenCalledWith('Ana Pérez', 'ana@example.com', 'secreta123');
    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain('secreta123');
  });

  it('surfaces the server message when registration fails', async () => {
    const serverResponse = new Response(
      JSON.stringify({ error: 'El usuario ya existe', code: 'USER_EXISTS' }),
      { status: 409, headers: { 'Content-Type': 'application/json' } },
    );
    const client = createClient({
      register: vi.fn(async () => {
        throw Object.assign(new Error('Response returned an error code'), { response: serverResponse });
      }),
    });
    const manager = new SessionManager({ client, storage });

    const rejection = await manager.register('Ana Pérez', 'ana@example.com', 'secreta123').catch((error) => error);

    expect(rejection).toBeInstanceOf(SessionAuthError);
    expect(rejection.info).toEqual({ message: 'El usuario ya existe', code: 'USER_EXISTS' });
    expect(manager.getAccessToken()).toBeNull();
  });

  it('keeps explicit light and dark theme tokens in the native app', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'App.tsx'), 'utf8');
    const tokensSource = readFileSync(resolve(process.cwd(), 'src/theme/tokens.ts'), 'utf8');

    expect(appSource).toContain('useAppearance');
    expect(tokensSource).toContain("scheme: 'light'");
    expect(tokensSource).toContain("scheme: 'dark'");
    for (const token of ['background', 'surface', 'label', 'tint', 'destructive']) {
      expect(tokensSource).toContain(token);
    }
  });

  it('reloads a persisted refresh token and rotates into an authenticated session', async () => {
    storage.value = 'refresh-from-storage';
    const client = createClient({ refresh: vi.fn(async () => pair('access-after-reload', 'refresh-after-reload')) });
    Object.assign(client, { me: vi.fn(async () => user) });
    const manager = new SessionManager({ client, storage });

    const result = await manager.restore();

    expect(result?.accessToken).toBe('access-after-reload');
    expect(result?.user).toEqual(user);
    expect(result).not.toHaveProperty('refreshToken');
    expect(JSON.stringify(result)).not.toContain('refresh-after-reload');
    expect(manager.getAccessToken()).toBe('access-after-reload');
    expect(storage.value).toBe('refresh-after-reload');
    expect(client.refresh).toHaveBeenCalledWith('refresh-from-storage');
  });

  it('replaces access and refresh tokens together during refresh rotation', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    const result = await manager.refresh();

    expect(manager.getAccessToken()).toBe('access-2');
    expect(storage.value).toBe('refresh-2');
    expect(storage.writes).toEqual(['refresh-1', 'refresh-2']);
    expect(result).not.toHaveProperty('refreshToken');
  });

  it('replaces both tokens when switching tenant', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    const result = await manager.switchTenant('tenant-2');

    expect(result.user?.tenantId).toBe('tenant-2');
    expect(result).not.toHaveProperty('refreshToken');
    expect(manager.getAccessToken()).toBe('access-3');
    expect(storage.value).toBe('refresh-3');
  });

  it('clears local session after tenant switching returns 401', async () => {
    const client = createClient({
      switchTenant: vi.fn(async () => {
        throw Object.assign(new Error('unauthorized'), { response: { status: 401 } });
      }),
    });
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    await expect(manager.switchTenant('tenant-2')).rejects.toThrow('Session expired');

    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
  });

  it('logs out remotely when possible and clears local session', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    await manager.logout();

    expect(client.logout).toHaveBeenCalledOnce();
    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
  });

  it('clears local session without calling remote logout when data access is unauthorized', async () => {
    const client = createClient();
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    await manager.clearLocalSession();

    expect(client.logout).not.toHaveBeenCalled();
    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
  });

  it('clears local session when remote logout fails', async () => {
    const client = createClient({ logout: vi.fn(async () => { throw new Error('network'); }) });
    const manager = new SessionManager({ client, storage });
    await manager.login('user@example.com', 'password');

    await expect(manager.logout()).rejects.toThrow('network');

    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
  });

  it('clears local session after a 401 and does not leak secrets to logs', async () => {
    const logs: unknown[][] = [];
    const client = createClient({
      refresh: vi.fn(async () => {
        throw Object.assign(new Error('unauthorized'), { response: { status: 401 } });
      }),
    });
    const manager = new SessionManager({ client, storage, logger: { warn: (...args) => logs.push(args) } });
    await manager.login('user@example.com', 'password');

    await expect(manager.refresh()).rejects.toThrow('Session expired');

    expect(manager.getAccessToken()).toBeNull();
    expect(storage.value).toBeUndefined();
    expect(JSON.stringify(logs)).not.toContain('access-1');
    expect(JSON.stringify(logs)).not.toContain('refresh-1');
  });

  it('surfaces the server error message and code after a failed login', async () => {
    const serverResponse = new Response(
      JSON.stringify({ error: 'Cuenta bloqueada. Intente nuevamente en 12 minutos.', code: 'ACCOUNT_LOCKED' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } },
    );
    const client = createClient({
      login: vi.fn(async () => {
        throw Object.assign(new Error('Response returned an error code'), { response: serverResponse });
      }),
    });
    const manager = new SessionManager({ client, storage });

    const rejection = await manager.login('user@example.com', 'wrong-password').catch((error) => error);

    expect(rejection).toBeInstanceOf(SessionAuthError);
    expect(rejection.message).toBe('Session expired');
    expect(rejection.info).toEqual({
      message: 'Cuenta bloqueada. Intente nuevamente en 12 minutos.',
      code: 'ACCOUNT_LOCKED',
    });
  });

  it('surfaces a connection message when the network request fails', async () => {
    const client = createClient({
      login: vi.fn(async () => {
        throw new TypeError('Network request failed');
      }),
    });
    const manager = new SessionManager({ client, storage });

    const rejection = await manager.login('user@example.com', 'password').catch((error) => error);

    expect(rejection).toBeInstanceOf(SessionAuthError);
    expect(rejection.info.message).toContain('No se pudo conectar con el servidor');
  });

  it('falls back to a safe generic message when the failure has no readable details', async () => {
    const client = createClient({
      login: vi.fn(async () => {
        throw Object.assign(new Error('invalid credentials'), { response: { status: 401 } });
      }),
    });
    const manager = new SessionManager({ client, storage });

    const rejection = await manager.login('user@example.com', 'wrong-password').catch((error) => error);

    expect(rejection).toBeInstanceOf(SessionAuthError);
    expect(rejection.info.message).toBe('No se pudo iniciar sesión. Verifica tus datos.');
    expect(rejection.info.code).toBeUndefined();
  });
});

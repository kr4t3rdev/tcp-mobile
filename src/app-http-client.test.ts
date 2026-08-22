import { describe, expect, it, vi } from 'vitest';
import { createAppHttpClient } from './app-http-client';

function makeSession() {
  return {
    getAccessToken: vi.fn(() => 'tok' as string | null),
    refresh: vi.fn(async () => ({})),
    clearLocalSession: vi.fn(async () => {}),
  };
}

describe('createAppHttpClient', () => {
  it('builds an authenticated client bound to the session', async () => {
    const session = makeSession();
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    const client = createAppHttpClient({ baseUrl: 'https://api.test', session, fetchApi: fetchMock as unknown as typeof fetch });

    const result = await client.get<{ ok: boolean }>('/x');

    expect(result).toEqual({ ok: true });
    expect(session.getAccessToken).toHaveBeenCalled();
  });

  it('refreshes once via the session on 401 and retries with the fresh token', async () => {
    let current = 'old';
    const session = {
      getAccessToken: vi.fn(() => current),
      refresh: vi.fn(async () => { current = 'fresh'; }),
      clearLocalSession: vi.fn(async () => {}),
    };
    const seenAuth: Array<string | null> = [];
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      seenAuth.push(new Headers(init?.headers).get('Authorization'));
      if (seenAuth.length === 1) {
        return new Response(JSON.stringify({ error: 'expired' }), { status: 401, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({ data: 1 }), { status: 200, headers: { 'content-type': 'application/json' } });
    });
    const client = createAppHttpClient({ baseUrl: 'https://api.test', session, fetchApi: fetchMock as unknown as typeof fetch });

    const result = await client.get<{ data: number }>('/secure');

    expect(result).toEqual({ data: 1 });
    expect(session.refresh).toHaveBeenCalledOnce();
    expect(seenAuth).toEqual(['Bearer old', 'Bearer fresh']);
  });

  it('clears the local session when the refreshed request still fails with 401', async () => {
    const session = makeSession();
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ error: 'expired' }), { status: 401, headers: { 'content-type': 'application/json' } }),
    );
    const onSessionExpired = vi.fn();
    const client = createAppHttpClient({
      baseUrl: 'https://api.test',
      session,
      fetchApi: fetchMock as unknown as typeof fetch,
      onSessionExpired,
    });

    await expect(client.get('/secure')).rejects.toMatchObject({ status: 401 });
    expect(session.refresh).toHaveBeenCalledOnce();
    expect(session.clearLocalSession).toHaveBeenCalledOnce();
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it('applies the retry policy to transient failures', async () => {
    let calls = 0;
    const session = makeSession();
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => {
      calls += 1;
      if (calls === 1) throw new TypeError('fetch failed');
      return new Response(JSON.stringify({ ok: 1 }), { status: 200, headers: { 'content-type': 'application/json' } });
    });
    const client = createAppHttpClient({
      baseUrl: 'https://api.test',
      session,
      fetchApi: fetchMock as unknown as typeof fetch,
      retry: { maxAttempts: 2, baseDelayMs: 1, sleep: async () => {} },
    });

    const result = await client.get<{ ok: number }>('/x');
    expect(result).toEqual({ ok: 1 });
    expect(calls).toBe(2);
  });
});

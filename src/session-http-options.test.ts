import { describe, expect, it, vi } from 'vitest';
import { createSessionHttpOptions } from './session-http-options';

function makeSession() {
  return {
    getAccessToken: vi.fn(() => 'tok'),
    refresh: vi.fn(async () => ({ accessToken: 'new' })),
    clearLocalSession: vi.fn(async () => {}),
  };
}

describe('createSessionHttpOptions', () => {
  it('reads the token from the session synchronously', async () => {
    const session = makeSession();
    const options = createSessionHttpOptions({ session });

    const token = await options.getToken();
    expect(token).toBe('tok');
    expect(session.getAccessToken).toHaveBeenCalledOnce();
  });

  it('refreshes through the session on demand', async () => {
    const session = makeSession();
    const options = createSessionHttpOptions({ session });

    await options.refreshOnUnauthorized?.();

    expect(session.refresh).toHaveBeenCalledOnce();
  });

  it('clears the local session via onUnauthorized', async () => {
    const session = makeSession();
    const options = createSessionHttpOptions({ session });

    await options.onUnauthorized?.();

    expect(session.clearLocalSession).toHaveBeenCalledOnce();
  });

  it('returns undefined handlers when asked to omit them', () => {
    const options = createSessionHttpOptions({ session: makeSession(), includeHandlers: false });
    expect(options.onUnauthorized).toBeUndefined();
    expect(options.refreshOnUnauthorized).toBeUndefined();
  });
});

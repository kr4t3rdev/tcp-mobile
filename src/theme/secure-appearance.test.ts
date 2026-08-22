import { describe, expect, it } from 'vitest';
import { __secureStoreControl } from '../../test/mocks/expo-secure-store';
import { createSecureAppearanceStorage } from './secure-appearance';

describe('createSecureAppearanceStorage', () => {
  it('returns null when nothing is stored', async () => {
    const storage = createSecureAppearanceStorage();

    expect(await storage.get()).toBeNull();
  });

  it('round trips a persisted appearance', async () => {
    const storage = createSecureAppearanceStorage();

    await storage.set('dark');
    expect(await storage.get()).toBe('dark');
  });

  it('uses a dedicated key independent of session tokens', async () => {
    const storage = createSecureAppearanceStorage();

    await storage.set('system');
    expect(await storage.get()).toBe('system');
    expect(__secureStoreControl.keys()).toContain('tcp.mobile.appearance');
    expect(__secureStoreControl.keys()).not.toContain('tcp.mobile.refresh-token');
  });
});
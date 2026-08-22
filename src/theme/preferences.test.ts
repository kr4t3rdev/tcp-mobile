import { beforeEach, describe, expect, it } from 'vitest';
import { createAppearancePreferences } from './preferences';
import type { Appearance, AppearanceStorage } from './types';

function createMemoryStorage(initial: string | null = null): AppearanceStorage & { writes: Appearance[] } {
  let value: Appearance | null = initial as Appearance | null;
  return {
    get: async () => value,
    set: async (appearance) => {
      value = appearance;
    },
    get writes() {
      return value ? [value] : [];
    },
  };
}

describe('createAppearancePreferences', () => {
  let storage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('defaults to system when nothing is stored', async () => {
    const preferences = createAppearancePreferences(storage);

    expect(await preferences.load()).toBe('system');
  });

  it('restores a persisted appearance', async () => {
    storage = createMemoryStorage('dark');
    const preferences = createAppearancePreferences(storage);

    expect(await preferences.load()).toBe('dark');
  });

  it('falls back to system when the stored value is invalid', async () => {
    storage = createMemoryStorage('sepia');
    const preferences = createAppearancePreferences(storage);

    expect(await preferences.load()).toBe('system');
  });

  it('falls back to system when the storage read fails', async () => {
    const failing: AppearanceStorage = {
      get: async () => {
        throw new Error('storage unavailable');
      },
      set: async () => undefined,
    };
    const preferences = createAppearancePreferences(failing);

    expect(await preferences.load()).toBe('system');
  });

  it('persists an appearance through the storage boundary', async () => {
    const preferences = createAppearancePreferences(storage);

    await preferences.save('dark');

    expect(await preferences.load()).toBe('dark');
  });

  it('round trips each supported appearance', async () => {
    const preferences = createAppearancePreferences(storage);
    for (const appearance of ['light', 'dark', 'system'] as const) {
      await preferences.save(appearance);
      expect(await preferences.load()).toBe(appearance);
    }
  });
});

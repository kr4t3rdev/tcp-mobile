import type { Appearance, AppearanceStorage } from './types';

const SUPPORTED_APPEARANCES: Appearance[] = ['light', 'dark', 'system'];

/**
 * @description Validates that a stored value is a supported appearance.
 * @param {unknown} value - Raw value read from storage.
 * @returns {boolean} True when the value is a supported appearance.
 */
function isAppearance(value: unknown): value is Appearance {
  return typeof value === 'string' && SUPPORTED_APPEARANCES.includes(value as Appearance);
}

/**
 * @description Loads and persists the appearance preference through an injectable storage boundary.
 * @param {AppearanceStorage} storage - Persistence boundary for the appearance preference.
 * @returns {{ load: () => Promise<Appearance>, save: (appearance: Appearance) => Promise<void> }} Preference accessors.
 */
export function createAppearancePreferences(storage: AppearanceStorage) {
  return {
    load: async (): Promise<Appearance> => {
      try {
        const stored = await storage.get();
        return isAppearance(stored) ? stored : 'system';
      } catch {
        return 'system';
      }
    },
    save: (appearance: Appearance): Promise<void> => storage.set(appearance),
  };
}
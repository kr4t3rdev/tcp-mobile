import * as SecureStore from 'expo-secure-store';
import type { Appearance, AppearanceStorage } from './types';

const APPEARANCE_KEY = 'tcp.mobile.appearance';

/**
 * @description Adapts Expo SecureStore to the appearance preference storage boundary.
 * @returns {AppearanceStorage} Persisted appearance storage implementation.
 */
export function createSecureAppearanceStorage(): AppearanceStorage {
  return {
    get: async () => {
      const stored = await SecureStore.getItemAsync(APPEARANCE_KEY);
      return stored as Appearance | null;
    },
    set: async (appearance) => {
      await SecureStore.setItemAsync(APPEARANCE_KEY, appearance);
    },
  };
}
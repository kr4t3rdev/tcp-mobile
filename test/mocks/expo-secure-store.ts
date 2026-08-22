const store = new Map<string, string>();

export const __secureStoreControl = {
  reset: () => store.clear(),
  keys: () => [...store.keys()],
};

/**
 * @description Test double for expo-secure-store backed by an in-memory map.
 * @param {string} key - Storage key.
 * @returns {Promise<string | null>} Stored value or null.
 */
export async function getItemAsync(key: string): Promise<string | null> {
  return store.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  store.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  store.delete(key);
}